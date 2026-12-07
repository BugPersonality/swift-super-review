import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readdir, readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { buildPlugin } from "../scripts/build.ts";
import { parseSimpleYaml, validatePlugin } from "../scripts/validate.ts";

const execFileAsync = promisify(execFile);
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

const EXPECTED_SKILLS = [
  "swift-defects",
  "swift-design",
  "swift-perf",
  "swift-profile-init",
  "swift-review",
  "swift-tests",
];

const EXPECTED_SHARED_FILES = [
  "challenger-core.md",
  "codex-harness.md",
  "finding-template.md",
  "output-contract.md",
  "phase0-profile.md",
  "version-gates.md",
];

async function exists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

function parseFrontmatter(markdown: string): Record<string, unknown> {
  const normalized = markdown.replace(/\r\n/g, "\n");
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(normalized);
  assert.ok(match, "Expected YAML frontmatter block");
  return parseSimpleYaml(match[1]) as Record<string, unknown>;
}

test("real repo passes buildPlugin and validatePlugin with 0 errors and clean shared/ sync", async () => {
  const buildResult = await buildPlugin(ROOT);
  assert.deepEqual(buildResult.skillsUpdated, EXPECTED_SKILLS);
  assert.deepEqual(buildResult.sharedFiles, EXPECTED_SHARED_FILES);

  const validateResult = await validatePlugin(ROOT);
  assert.deepEqual(validateResult.errors, [], `Validation errors:\n${validateResult.errors.join("\n")}`);
  assert.deepEqual(validateResult.skillsChecked, EXPECTED_SKILLS);
  assert.equal(validateResult.sharedFilesCount, EXPECTED_SHARED_FILES.length);

  // Verify byte-for-byte identical sync in all 6 skills and zero stale files
  for (const skill of EXPECTED_SKILLS) {
    const skillSharedDir = join(ROOT, "skills", skill, "references", "shared");
    const entries = (await readdir(skillSharedDir, { withFileTypes: true }))
      .filter((e) => e.isFile())
      .map((e) => e.name)
      .sort();
    assert.deepEqual(entries, EXPECTED_SHARED_FILES, `Unexpected shared files in ${skill}`);

    for (const fileName of EXPECTED_SHARED_FILES) {
      const canonical = await readFile(join(ROOT, "shared", fileName));
      const synced = await readFile(join(skillSharedDir, fileName));
      assert.ok(canonical.equals(synced), `Shared file drift in ${skill}/references/shared/${fileName}`);
    }
  }
});

test("CLI entrypoints scripts/build.ts and scripts/validate.ts exit 0 on real repo", async () => {
  const buildRun = await execFileAsync(process.execPath, [join(ROOT, "scripts", "build.ts")], {
    cwd: ROOT,
  });
  assert.match(buildRun.stdout, /synced 6 shared file\(s\) into 6 skill\(s\)/);

  const validateRun = await execFileAsync(process.execPath, [join(ROOT, "scripts", "validate.ts")], {
    cwd: ROOT,
  });
  assert.match(validateRun.stdout, /Validated 6 skill\(s\).*: 0 errors\./);
});

test("Codex plugin and marketplace manifests are valid JSON and match package.json", async () => {
  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8")) as {
    name: string;
    version: string;
    scripts: Record<string, string>;
  };

  const pluginJson = JSON.parse(
    await readFile(join(ROOT, ".codex-plugin", "plugin.json"), "utf8"),
  ) as {
    name: string;
    version: string;
    skills: string;
    mcpServers?: unknown;
    interface?: {
      displayName?: string;
      logo?: string;
      composerIcon?: string;
      capabilities?: string[];
    };
  };

  assert.equal(pluginJson.name, pkg.name);
  assert.equal(pluginJson.version, pkg.version);
  assert.equal(pluginJson.skills, "./skills/");
  assert.equal("mcpServers" in pluginJson, false, "Zero-runtime plugin must not declare mcpServers");
  assert.ok(pluginJson.interface?.displayName, "plugin.json must declare interface.displayName");
  assert.ok(pluginJson.interface?.logo, "plugin.json must declare interface.logo");
  assert.ok(pluginJson.interface?.composerIcon, "plugin.json must declare interface.composerIcon");
  assert.equal(await exists(resolve(ROOT, pluginJson.interface.logo)), true);
  assert.equal(await exists(resolve(ROOT, pluginJson.interface.composerIcon)), true);

  const marketplace = JSON.parse(
    await readFile(join(ROOT, ".agents", "plugins", "marketplace.json"), "utf8"),
  ) as {
    name: string;
    version: string;
    interface?: { displayName?: string };
    plugins?: Array<{
      name?: string;
      source?: { source?: string; path?: string };
    }>;
  };

  assert.equal(marketplace.name, pkg.name);
  assert.equal(marketplace.version, pkg.version);
  assert.equal(marketplace.interface?.displayName, pluginJson.interface?.displayName);
  assert.ok(Array.isArray(marketplace.plugins) && marketplace.plugins.length >= 1);
  assert.equal(marketplace.plugins[0].name, pkg.name);
  assert.equal(marketplace.plugins[0].source?.source, "local");
  assert.equal(marketplace.plugins[0].source?.path, "./");
});

test("all 6 skills satisfy invocation safety, frontmatter, and openai.yaml contracts", async () => {
  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8")) as { version: string };

  for (const skill of EXPECTED_SKILLS) {
    const skillDir = join(ROOT, "skills", skill);
    const skillMd = await readFile(join(skillDir, "SKILL.md"), "utf8");
    const fm = parseFrontmatter(skillMd);

    assert.equal(fm.name, skill, `${skill}/SKILL.md frontmatter name mismatch`);
    assert.equal(typeof fm.description, "string");
    assert.ok((fm.description as string).trim().length > 10);
    assert.equal(fm["disable-model-invocation"], true, `${skill}/SKILL.md must disable model invocation`);

    const metadata = fm.metadata as Record<string, unknown> | undefined;
    assert.equal(metadata?.version, pkg.version, `${skill}/SKILL.md metadata.version must match package.json`);

    const openAiYaml = await readFile(join(skillDir, "agents", "openai.yaml"), "utf8");
    const parsed = parseSimpleYaml(openAiYaml) as {
      interface?: Record<string, unknown>;
      policy?: Record<string, unknown>;
    };

    assert.equal(typeof parsed.interface?.display_name, "string");
    assert.equal(typeof parsed.interface?.short_description, "string");
    assert.equal(typeof parsed.interface?.default_prompt, "string");
    assert.equal(
      parsed.policy?.allow_implicit_invocation,
      false,
      `${skill}/agents/openai.yaml must set allow_implicit_invocation: false`,
    );

    assert.equal(
      await exists(join(skillDir, "references", "workflow.md")),
      true,
      `${skill} must include references/workflow.md`,
    );
  }
});

test("shared instruction contracts enforce session model inheritance, Russian default, iOS 15-16 lock, and Exit Tests ban", async () => {
  const harness = await readFile(join(ROOT, "shared", "codex-harness.md"), "utf8");
  assert.match(harness, /NEVER hardcode a model identifier/i);
  assert.match(harness, /inherit the user's active Codex session model and reasoning effort/i);

  const output = await readFile(join(ROOT, "shared", "output-contract.md"), "utf8");
  assert.match(output, /Default output language:\s*Russian/i);
  assert.match(output, /### 1\. Блокеры/);
  assert.match(output, /### 2\. Выдумки AI/);
  assert.match(output, /### 3\. Гигиена View/);
  assert.match(output, /### 4\. Требует подтверждения/);

  const gates = await readFile(join(ROOT, "shared", "version-gates.md"), "utf8");
  assert.match(gates, /Strict iOS 15–16 Lock/i);
  assert.match(gates, /@Observable/);
  assert.match(gates, /ScrollPosition/);
  assert.match(gates, /Liquid Glass/);
  assert.match(gates, /Swift Testing Exit Tests/i);
  assert.match(gates, /#expect\(processExitsWith:\)/);
  assert.match(gates, /DO NOT RUN on iOS Simulator or physical iOS devices/i);
  assert.match(gates, /Hard Ban:/i);

  const phase0 = await readFile(join(ROOT, "shared", "phase0-profile.md"), "utf8");
  assert.match(phase0, /SWIFT_APPROACHABLE_CONCURRENCY/);
  assert.match(phase0, /SWIFT_DEFAULT_ACTOR_ISOLATION/);
  assert.match(phase0, /explicit_on/);
  assert.match(phase0, /explicit_off/);
  assert.match(phase0, /unset_inherited/);
  assert.match(phase0, /diff-only/);

  const challenger = await readFile(join(ROOT, "shared", "challenger-core.md"), "utf8");
  assert.match(challenger, /Line 5 — Anti-Dogma & Hard Target Lock/);
  for (const verdict of ["`stands`", "`falls`", "`tradeoff`", "`disputed`", "`no verdict`"]) {
    assert.ok(challenger.includes(verdict), `challenger-core.md missing verdict ${verdict}`);
  }
});

test("README installation docs match manifests, skills, and local links", async () => {
  const readme = await readFile(join(ROOT, "README.md"), "utf8");

  assert.ok(readme.includes(".codex-plugin/plugin.json"));
  assert.ok(readme.includes(".agents/plugins/marketplace.json"));
  assert.ok(readme.includes("Swift Super Review"));
  assert.ok(readme.includes("npm run build"));
  assert.ok(readme.includes("npm run validate"));
  assert.ok(readme.includes("npm test"));

  for (const skill of EXPECTED_SKILLS) {
    assert.ok(readme.includes(`$${skill}`), `README.md should document $${skill}`);
  }

  for (const referencedPath of [
    "examples/profile-bdui-hybrid.md",
    "LICENSE",
    "THIRD_PARTY_NOTICES.md",
  ]) {
    assert.ok(readme.includes(referencedPath), `README.md should link ${referencedPath}`);
    assert.equal(await exists(join(ROOT, referencedPath)), true, `Missing README target ${referencedPath}`);
  }
});

test("evaluation fixtures exist with prompt, expected rubric, and source/diff artifacts", async () => {
  assert.equal(await exists(join(ROOT, "evals", "README.md")), true);

  const expectedEvalDirs = [
    "01-ios15-target-lock",
    "02-ai-slop-reuse-blast-radius",
    "03-view-hygiene-bdui-hybrid",
  ];

  for (const evalDir of expectedEvalDirs) {
    const base = join(ROOT, "evals", evalDir);
    assert.equal(await exists(join(base, "prompt.md")), true, `Missing prompt.md in evals/${evalDir}`);
    assert.equal(await exists(join(base, "expected.md")), true, `Missing expected.md in evals/${evalDir}`);
    assert.equal(await exists(join(base, "PR.diff")), true, `Missing PR.diff in evals/${evalDir}`);
    assert.equal(await exists(join(base, "Package.swift")), true, `Missing Package.swift in evals/${evalDir}`);
  }
});
