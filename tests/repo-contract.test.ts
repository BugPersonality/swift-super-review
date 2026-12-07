import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { lstat, mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { buildPlugin } from "../scripts/build.ts";
import { parseSimpleYaml, validatePlugin } from "../scripts/validate.ts";

const execFileAsync = promisify(execFile);
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

const EXPECTED_SKILLS = [
  "swift-craft",
  "swift-defects",
  "swift-design",
  "swift-learn",
  "swift-perf",
  "swift-profile-init",
  "swift-review",
  "swift-tests",
];

const EXPECTED_SHARED_FILES = [
  "challenger-core.md",
  "codex-harness.md",
  "finding-template.md",
  "freehand-harness.md",
  "output-contract.md",
  "phase0-profile.md",
  "project-memory.md",
  "version-gates.md",
];

const CANONICAL_TASTE_TAGS = [
  "[dto]",
  "[bdui-widget]",
  "[swiftui-view]",
  "[uikit-hybrid]",
  "[architecture]",
  "[reuse]",
  "[scope]",
  "[naming]",
  "[tests]",
];

const PERSONAL_HOME_PATH_RE = /(?:^|[\s(`"'])\/Users\/[A-Za-z0-9._-]+\//;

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
  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8")) as { version: string };
  const buildResult = await buildPlugin(ROOT);
  assert.equal(buildResult.version, pkg.version);
  assert.deepEqual(buildResult.skillsUpdated, EXPECTED_SKILLS);
  assert.deepEqual(buildResult.sharedFiles, EXPECTED_SHARED_FILES);

  const validateResult = await validatePlugin(ROOT);
  assert.deepEqual(validateResult.errors, [], `Validation errors:\n${validateResult.errors.join("\n")}`);
  assert.deepEqual(validateResult.skillsChecked, EXPECTED_SKILLS);
  assert.equal(validateResult.sharedFilesCount, EXPECTED_SHARED_FILES.length);

  // Verify byte-for-byte identical sync in all 8 skills and zero stale files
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
  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8")) as { version: string };

  const buildRun = await execFileAsync(process.execPath, [join(ROOT, "scripts", "build.ts")], {
    cwd: ROOT,
  });
  assert.match(
    buildRun.stdout,
    new RegExp(`Built swift-super-review ${pkg.version.replace(/\./g, "\\.")}: synced 8 shared file\\(s\\) into 8 skill\\(s\\)`),
  );

  const validateRun = await execFileAsync(process.execPath, [join(ROOT, "scripts", "validate.ts")], {
    cwd: ROOT,
  });
  assert.match(validateRun.stdout, /Validated 8 skill\(s\).*and 8 shared module\(s\): 0 errors\./);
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

test("all 8 skills satisfy invocation safety, frontmatter, and openai.yaml contracts", async () => {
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

test("out-of-repo local memory contract enforces ~/.codex/swift-craft/ zero-footprint 4-file schema", async () => {
  const memory = await readFile(join(ROOT, "shared", "project-memory.md"), "utf8");
  assert.match(memory, /~\/\.codex\/swift-craft\/<project-slug>\//);
  assert.match(memory, /Zero-Footprint Guarantee/i);
  assert.match(memory, /NEVER.*create, modify, stage, commit, or add `\.gitignore`/i);
  assert.match(memory, /<BASE>-<HASH6>/);
  assert.match(memory, /SHA-256/i);

  for (const memoryFile of ["profile.md", "exemplars.md", "taste-rules.md", "components-index.md"]) {
    assert.ok(memory.includes(memoryFile), `shared/project-memory.md missing ${memoryFile}`);
  }
  for (const tag of CANONICAL_TASTE_TAGS) {
    assert.ok(memory.includes(tag), `shared/project-memory.md missing canonical tag ${tag}`);
  }
  assert.match(memory, /10–12 rules per tag/i);
  assert.match(memory, /Tag-Selective Loading/i);
  assert.match(memory, /Level 1.*Hard Target Lock/i);
  assert.match(memory, /Never overridden/i);

  const phase0 = await readFile(join(ROOT, "shared", "phase0-profile.md"), "utf8");
  assert.match(phase0, /~\/\.codex\/swift-craft\/<project-slug>\//);
  assert.match(phase0, /local_memory_path/);
  assert.match(phase0, /loaded_taste_tags/);
  assert.match(phase0, /matched_exemplars/);

  const challenger = await readFile(join(ROOT, "shared", "challenger-core.md"), "utf8");
  assert.match(challenger, /~\/\.codex\/swift-craft\/<project-slug>\/taste-rules\.md/);
  assert.match(challenger, /Level 1.*Hard Target Lock/i);
  assert.match(challenger, /Level 2.*Authoritative Project & Personal Policy/i);
});

test("$swift-craft enforces Golden Exemplar read-before-write, 10-15 line Spec Gate hard stop, self-check, and ios_min Target Lock", async () => {
  const craftDir = join(ROOT, "skills", "swift-craft");
  for (const rel of [
    "SKILL.md",
    "references/workflow.md",
    "references/spec-gate-template.md",
    "references/self-check.md",
  ]) {
    assert.equal(await exists(join(craftDir, rel)), true, `Missing skills/swift-craft/${rel}`);
  }

  const skillMd = await readFile(join(craftDir, "SKILL.md"), "utf8");
  const workflow = await readFile(join(craftDir, "references", "workflow.md"), "utf8");
  const specGate = await readFile(join(craftDir, "references", "spec-gate-template.md"), "utf8");
  const selfCheck = await readFile(join(craftDir, "references", "self-check.md"), "utf8");

  assert.match(skillMd, /~\/\.codex\/swift-craft\/<project-slug>\//);
  assert.match(skillMd, /Spec-Gate Lock/i);
  assert.match(skillMd, /Hard iOS Target Lock/i);
  assert.match(skillMd, /ios_min/);

  assert.match(workflow, /Read-Before-Write/i);
  assert.match(workflow, /Open Golden Exemplar/i);
  assert.match(workflow, /2–3 closest\s+recent sibling/i);
  assert.match(workflow, /Anti-Invention Spec Gate \(10–15 Lines Before Any Edit\)/i);
  assert.match(workflow, /STOP here and ask the user for approval/i);
  assert.match(workflow, /Mandatory Pre-Delivery Self-Check/i);
  assert.match(workflow, /Hard iOS Target Lock/i);
  assert.match(workflow, /\$swift-learn/);

  assert.match(specGate, /10–15/);
  assert.match(specGate, /Hard stop/i);
  assert.match(specGate, /НЕ трогаем/);
  assert.match(specGate, /НЕ выдумываем/);

  assert.match(selfCheck, /Zero APIs above `ios_min`/i);
  assert.match(selfCheck, /taste-rules\.md/i);
  assert.match(selfCheck, /Golden Exemplar/i);
  assert.match(selfCheck, /Zero reinvented components/i);
  assert.match(selfCheck, /Deletion Test/i);
});

test("$swift-learn enforces 5 modes, author-only bootstrap, 10-12 rule budget, and ~/.codex/swift-craft/-only writes", async () => {
  const learnDir = join(ROOT, "skills", "swift-learn");
  for (const rel of [
    "SKILL.md",
    "references/workflow.md",
    "references/distillation-rubric.md",
    "assets/memory-templates.md",
  ]) {
    assert.equal(await exists(join(learnDir, rel)), true, `Missing skills/swift-learn/${rel}`);
  }

  const skillMd = await readFile(join(learnDir, "SKILL.md"), "utf8");
  const workflow = await readFile(join(learnDir, "references", "workflow.md"), "utf8");
  const rubric = await readFile(join(learnDir, "references", "distillation-rubric.md"), "utf8");

  assert.match(skillMd, /~\/\.codex\/swift-craft\/<project-slug>\//);
  assert.match(skillMd, /НИКОГДА не создавайте, не редактируйте и не удаляйте файлы внутри рабочего репозитория/i);
  assert.match(skillMd, /ТОЛЬКО после подтверждения|Только после подтверждения/i);
  for (const mode of ["`from-diff`", "`from-mr`", "`bootstrap`", "`note`", "`compact`"]) {
    assert.ok(skillMd.includes(mode), `swift-learn/SKILL.md missing mode ${mode}`);
  }

  assert.match(workflow, /git log --author=/);
  assert.match(workflow, /Режим 1: `bootstrap`/);
  assert.match(workflow, /Режим 2: `from-diff`/);
  assert.match(workflow, /Режим 3: `note`/);
  assert.match(workflow, /Режим 4: `compact`/);
  assert.match(workflow, /Режим 5: `from-mr`/);
  assert.match(workflow, /10–12 правил на тег/);
  assert.match(workflow, /ACE Micro-Delta/i);
  assert.match(workflow, /~\/\.codex\/swift-craft\/<project-slug>\//);

  assert.match(rubric, /10–12 правил/);
  assert.match(rubric, /ETH Zurich/i);
  assert.match(rubric, /applies_to:/);
  assert.match(rubric, /ACE Micro-Delta/i);
  assert.ok(rubric.includes("❌") && rubric.includes("✅"), "distillation-rubric.md must specify ❌ / ✅ format");
  for (const tag of CANONICAL_TASTE_TAGS) {
    assert.ok(rubric.includes(tag), `distillation-rubric.md missing canonical tag ${tag}`);
  }
});

test("v1.2.0 MR-survival, anti-slop complexity parity, auto-verify harness, and inline compound hooks are enforced", async () => {
  const memory = await readFile(join(ROOT, "shared", "project-memory.md"), "utf8");
  assert.match(memory, /gotchas\.md/);
  assert.match(memory, /applies_to:/);
  assert.match(memory, /ETH Zurich/i);
  assert.match(memory, /ACE Micro-Delta/i);
  assert.match(memory, /Inline Compound Hook/i);

  const phase0 = await readFile(join(ROOT, "shared", "phase0-profile.md"), "utf8");
  assert.match(phase0, /auto_verify_tools/);
  assert.match(phase0, /applies_to:/);

  const craftWorkflow = await readFile(join(ROOT, "skills", "swift-craft", "references", "workflow.md"), "utf8");
  assert.match(craftWorkflow, /Automatic Local Verify Harness/i);
  assert.match(craftWorkflow, /Complexity-Parity/i);
  assert.match(craftWorkflow, /Inline Compound Hook/i);

  const reviewWorkflow = await readFile(join(ROOT, "skills", "swift-review", "references", "workflow.md"), "utf8");
  assert.match(reviewWorkflow, /Inline Compound Hook/i);
  assert.match(reviewWorkflow, /source: MR #/);

  const slopLens = await readFile(
    join(ROOT, "skills", "swift-review", "references", "lenses", "ai-slop-and-scope.md"),
    "utf8",
  );
  assert.match(slopLens, /Model & DTO over-complication/i);
  assert.match(slopLens, /System Boundary Rule/i);
  assert.match(slopLens, /Complexity parity breach/i);
});

test("v1.3.0 enforces Affirmative Reflex (anti-Pink-Elephant), System Boundary Rule, isolated De-Slop Simplifier, and CMI rule lifecycle", async () => {
  const memory = await readFile(join(ROOT, "shared", "project-memory.md"), "utf8");
  assert.match(memory, /Affirmative Reflex/i);
  assert.match(memory, /Pink Elephant/i);
  assert.match(memory, /System Boundary Rule/i);
  assert.match(memory, /CMI Conflict Check/i);
  assert.match(memory, /added: YYYY-MM/);

  const craftWorkflow = await readFile(join(ROOT, "skills", "swift-craft", "references", "workflow.md"), "utf8");
  assert.match(craftWorkflow, /System Boundary Rule/i);
  assert.match(craftWorkflow, /De-Slop \/ Code-Simplifier/i);
  assert.match(craftWorkflow, /Self-Conditioning/i);
  assert.match(craftWorkflow, /Senior Sniff Test/i);

  const specGate = await readFile(join(ROOT, "skills", "swift-craft", "references", "spec-gate-template.md"), "utf8");
  assert.match(specGate, /Допущения \(Think Before Coding\)/);

  const learnRubric = await readFile(
    join(ROOT, "skills", "swift-learn", "references", "distillation-rubric.md"),
    "utf8",
  );
  assert.match(learnRubric, /Affirmative Reflex/i);
  assert.match(learnRubric, /CMI Conflict Check/i);
  assert.match(learnRubric, /Revocation/i);
  assert.match(learnRubric, /added: YYYY-MM/);

  // Anti–Pink Elephant regression guard: zero // ❌ bad-code lines inside fenced Swift blocks in memory templates/examples
  for (const rel of [
    "examples/taste-rules-example.md",
    "skills/swift-learn/assets/memory-templates.md",
  ]) {
    const content = await readFile(join(ROOT, rel), "utf8");
    const swiftBlocks = [...content.matchAll(/```swift\n([\s\S]*?)```/g)].map((m) => m[1]);
    assert.ok(swiftBlocks.length > 0, `${rel} should include positive Swift examples`);
    for (const block of swiftBlocks) {
      assert.equal(
        /\/\/\s*❌/.test(block),
        false,
        `${rel} must not embed '// ❌' bad-code blocks inside Swift snippets (Pink Elephant rule)`,
      );
    }
  }
});

test("$swift-profile-init defaults to ~/.codex/swift-craft/ with zero footprint in work repo", async () => {
  const initDir = join(ROOT, "skills", "swift-profile-init");
  const skillMd = await readFile(join(initDir, "SKILL.md"), "utf8");
  const workflow = await readFile(join(initDir, "references", "workflow.md"), "utf8");

  assert.match(skillMd, /~\/\.codex\/swift-craft\/<project-slug>\/profile\.md/);
  assert.match(skillMd, /zero-footprint/i);
  assert.match(skillMd, /--in-repo/);
  assert.match(skillMd, /\.super-review\/profile\.md/);
  assert.match(skillMd, /ТОЛЬКО после показа полного черновика|Только после подтверждения/i);

  assert.match(workflow, /~\/\.codex\/swift-craft\/<project-slug>\/profile\.md/);
  assert.match(workflow, /--in-repo/);
  assert.match(workflow, /ноль.*файлов и правок в рабочем репозитории|не изменяйте/i);
});

test("examples/taste-rules-example.md exists and documents the private extension DTO pattern", async () => {
  const examplePath = join(ROOT, "examples", "taste-rules-example.md");
  assert.equal(await exists(examplePath), true, "Missing examples/taste-rules-example.md");

  const content = await readFile(examplePath, "utf8");
  assert.match(content, /~\/\.codex\/swift-craft\/<project-slug>\/taste-rules\.md/);
  assert.ok(content.includes("[dto]"), "taste-rules-example.md must include [dto] section");
  assert.match(content, /private extension\s+\w+Response/);
  assert.ok(content.includes("❌") && content.includes("✅"), "taste-rules-example.md must include ❌ / ✅ snippets");
  for (const tag of ["[bdui-widget]", "[swiftui-view]", "[reuse]", "[scope]"]) {
    assert.ok(content.includes(tag), `taste-rules-example.md should include ${tag} section`);
  }
  assert.equal(
    PERSONAL_HOME_PATH_RE.test(content),
    false,
    "examples/taste-rules-example.md must not contain machine-local /Users/<user>/ paths",
  );
});

test("README installation docs match manifests, all 8 skills, local links, and zero /Users/ paths", async () => {
  const readme = await readFile(join(ROOT, "README.md"), "utf8");

  assert.ok(readme.includes(".codex-plugin/plugin.json"));
  assert.ok(readme.includes(".agents/plugins/marketplace.json"));
  assert.ok(readme.includes("Swift Super Review"));
  assert.ok(readme.includes("~/.codex/swift-craft/<project-slug>/"));
  assert.ok(readme.includes("npm run build"));
  assert.ok(readme.includes("npm run validate"));
  assert.ok(readme.includes("npm test"));
  assert.equal(
    PERSONAL_HOME_PATH_RE.test(readme),
    false,
    "README.md must not contain machine-local /Users/<user>/ paths",
  );

  for (const skill of EXPECTED_SKILLS) {
    assert.ok(readme.includes(`$${skill}`), `README.md should document $${skill}`);
  }

  for (const referencedPath of [
    "examples/taste-rules-example.md",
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

test("v1.4.0 FreeHand dual-harness adapter and scripts/install.sh work cleanly without polluting work repos", async () => {
  const fh = await readFile(join(ROOT, "shared", "freehand-harness.md"), "utf8");
  assert.match(fh, /freehand login/i);
  assert.match(fh, /~\/\.freehand\/skills\//);
  assert.match(fh, /~\/\.codex\/swift-craft\/<project-slug>\//);
  assert.match(fh, /freehand -p/);
  assert.match(fh, /git status --porcelain/);
  assert.match(fh, /NEVER hardcode a model identifier/i);
  assert.match(fh, /without a built-in sandbox/i);

  const installScript = join(ROOT, "scripts", "install.sh");
  assert.equal(await exists(installScript), true, "Missing scripts/install.sh");

  // Run scripts/install.sh against an isolated temporary HOME for --all and --uninstall
  const tempHome = await mkdtemp(join(tmpdir(), "ssr-install-test-"));
  try {
    const env = { ...process.env, HOME: tempHome };
    const installRes = await execFileAsync("bash", [installScript, "--all"], { cwd: ROOT, env });
    assert.match(installRes.stdout, /Linked 8 skill\(s\) into .*\/\.codex\/skills/);
    assert.match(installRes.stdout, /Linked 8 skill\(s\) into .*\/\.freehand\/skills/);

    for (const target of [".codex", ".freehand"]) {
      for (const skill of EXPECTED_SKILLS) {
        const linkPath = join(tempHome, target, "skills", skill);
        const info = await lstat(linkPath);
        assert.equal(info.isSymbolicLink(), true, `Expected symlink at ${linkPath}`);
      }
    }

    const uninstallRes = await execFileAsync("bash", [installScript, "--all", "--uninstall"], { cwd: ROOT, env });
    assert.match(uninstallRes.stdout, /Removed 8 skill symlink\(s\) from .*\/\.codex\/skills/);
    assert.match(uninstallRes.stdout, /Removed 8 skill symlink\(s\) from .*\/\.freehand\/skills/);

    for (const target of [".codex", ".freehand"]) {
      for (const skill of EXPECTED_SKILLS) {
        const linkPath = join(tempHome, target, "skills", skill);
        assert.equal(await exists(linkPath), false, `Expected symlink removed at ${linkPath}`);
      }
    }
  } finally {
    await rm(tempHome, { recursive: true, force: true });
  }
});
