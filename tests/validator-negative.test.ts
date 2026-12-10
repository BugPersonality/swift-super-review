import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { buildPlugin, SKILL_SHARED_MAP } from "../scripts/build.ts";
import { validatePlugin } from "../scripts/validate.ts";

const execFileAsync = promisify(execFile);
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

const ALL_CANONICAL_SHARED_FILES = [
  "challenger-core.md",
  "codex-harness.md",
  "finding-template.md",
  "freehand-harness.md",
  "memory-read-contract.md",
  "output-contract.md",
  "phase0-profile.md",
  "project-memory.md",
  "version-gates.md",
];

function renderSharedLinks(files: readonly string[], prefix: string): string {
  return files.map((fileName) => `- [${fileName}](${prefix}${fileName})`).join("\n");
}

function renderAgentsMd(sharedFiles: readonly string[], statedCount = sharedFiles.length): string {
  return [
    "# AGENTS.md",
    "",
    `- \`shared/*.md\`: Canonical source for all ${statedCount} cross-skill modules (${sharedFiles.map((f) => `\`${f}\``).join(", ")}).`,
    "",
  ].join("\n");
}

async function createValidFixtureRepo(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "swift-super-review-test-"));

  await mkdir(join(dir, ".codex-plugin"), { recursive: true });
  await mkdir(join(dir, ".agents", "plugins"), { recursive: true });
  await mkdir(join(dir, "assets"), { recursive: true });
  await mkdir(join(dir, "shared"), { recursive: true });
  await mkdir(join(dir, "skills", "swift-review", "agents"), { recursive: true });
  await mkdir(join(dir, "skills", "swift-review", "references"), { recursive: true });
  await mkdir(join(dir, "skills", "swift-defects", "agents"), { recursive: true });
  await mkdir(join(dir, "skills", "swift-defects", "references"), { recursive: true });

  await writeFile(
    join(dir, "package.json"),
    JSON.stringify({ name: "swift-super-review", version: "2.0.0" }, null, 2) + "\n",
    "utf8",
  );
  await writeFile(
    join(dir, ".codex-plugin", "plugin.json"),
    JSON.stringify(
      {
        name: "swift-super-review",
        version: "2.0.0",
        skills: "./skills/",
        interface: {
          displayName: "Swift Super Review",
          logo: "./assets/logo.svg",
          composerIcon: "./assets/logo.svg",
          capabilities: ["Read", "Write"],
        },
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );
  await writeFile(
    join(dir, ".agents", "plugins", "marketplace.json"),
    JSON.stringify(
      {
        name: "swift-super-review",
        version: "2.0.0",
        plugins: [
          {
            name: "swift-super-review",
            source: { source: "local", path: "./" },
          },
        ],
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );
  await writeFile(join(dir, "assets", "logo.svg"), "<svg></svg>\n", "utf8");
  await writeFile(join(dir, "AGENTS.md"), renderAgentsMd(ALL_CANONICAL_SHARED_FILES), "utf8");

  for (const fileName of ALL_CANONICAL_SHARED_FILES) {
    await writeFile(
      join(dir, "shared", fileName),
      `# ${fileName}\nSwift-only shared module fixture.\n`,
      "utf8",
    );
  }

  for (const skill of ["swift-review", "swift-defects"]) {
    const mapped = SKILL_SHARED_MAP[skill];
    await writeFile(
      join(dir, "skills", skill, "SKILL.md"),
      [
        "---",
        `name: ${skill}`,
        'description: "Swift-only test fixture skill."',
        "disable-model-invocation: true",
        "metadata:",
        '  version: "2.0.0"',
        "---",
        "",
        `# ${skill}`,
        "See [workflow](references/workflow.md).",
        "",
      ].join("\n"),
      "utf8",
    );
    await writeFile(
      join(dir, "skills", skill, "agents", "openai.yaml"),
      [
        "interface:",
        `  display_name: "${skill}"`,
        '  short_description: "Fixture skill"',
        `  default_prompt: "Use $${skill}"`,
        "policy:",
        "  allow_implicit_invocation: false",
        "",
      ].join("\n"),
      "utf8",
    );
    await writeFile(
      join(dir, "skills", skill, "references", "workflow.md"),
      `# Workflow\n${renderSharedLinks(mapped, "shared/")}\n`,
      "utf8",
    );
  }

  await buildPlugin(dir);
  const check = await validatePlugin(dir);
  assert.deepEqual(check.errors, [], `Baseline fixture unexpectedly failed: ${check.errors.join("; ")}`);
  return dir;
}

test("validator catches ../ cross-skill relative links", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await writeFile(
      join(dir, "skills", "swift-review", "references", "workflow.md"),
      [
        "# Workflow",
        renderSharedLinks(SKILL_SHARED_MAP["swift-review"], "shared/"),
        "Leak [other skill](../../swift-defects/SKILL.md).",
      ].join("\n"),
      "utf8",
    );
    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) => /Cross-skill or out-of-skill relative link/i.test(e)),
      `Expected cross-skill link error, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches broken local relative links", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await writeFile(
      join(dir, "skills", "swift-review", "references", "workflow.md"),
      [
        "# Workflow",
        renderSharedLinks(SKILL_SHARED_MAP["swift-review"], "shared/"),
        "Broken [missing](lenses/nonexistent.md).",
      ].join("\n"),
      "utf8",
    );
    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) => /Broken local markdown link/i.test(e)),
      `Expected broken link error, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches shared/ drift and stale extra shared files", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await writeFile(
      join(dir, "skills", "swift-review", "references", "shared", "version-gates.md"),
      "# Drifted content\n",
      "utf8",
    );
    await writeFile(
      join(dir, "skills", "swift-defects", "references", "shared", "stale.md"),
      "# Stale file\n",
      "utf8",
    );
    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) => /Shared file drift/i.test(e)),
      `Expected shared drift error, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) => /Stale extra file/i.test(e)),
      `Expected stale extra file error, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches unmapped extra shared files violating SKILL_SHARED_MAP and unused canonical shared modules", async () => {
  const dir = await createValidFixtureRepo();
  try {
    // project-memory.md is canonical in shared/ but NOT mapped to swift-review
    await writeFile(
      join(dir, "skills", "swift-review", "references", "shared", "project-memory.md"),
      "# Unmapped shared copy\n",
      "utf8",
    );
    // orphan-module.md is in shared/ but not referenced by any skill in SKILL_SHARED_MAP
    await writeFile(
      join(dir, "shared", "orphan-module.md"),
      "# Unused canonical shared module\n",
      "utf8",
    );

    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) =>
        /Stale extra file in skills\/swift-review\/references\/shared\/project-memory\.md.*not mapped in SKILL_SHARED_MAP/i.test(
          e,
        ),
      ),
      `Expected unmapped SKILL_SHARED_MAP error, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) => /Unused canonical shared module shared\/orphan-module\.md/i.test(e)),
      `Expected unused canonical shared module error, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches orphan unreachable files in references/ and assets/", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await writeFile(
      join(dir, "skills", "swift-review", "references", "orphan-lens.md"),
      "# Never linked from SKILL.md or workflow.md\n",
      "utf8",
    );
    await mkdir(join(dir, "skills", "swift-defects", "assets"), { recursive: true });
    await writeFile(
      join(dir, "skills", "swift-defects", "assets", "unused-template.md"),
      "# Orphan asset\n",
      "utf8",
    );

    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) => /Orphan unreachable file in skill 'swift-review': references\/orphan-lens\.md/.test(e)),
      `Expected orphan references/ error, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) =>
        /Orphan unreachable file in skill 'swift-defects': assets\/unused-template\.md/.test(e),
      ),
      `Expected orphan assets/ error, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches AGENTS.md shared-module drift (missing module, nonexistent module, wrong count)", async () => {
  const dir = await createValidFixtureRepo();
  try {
    // Omit memory-read-contract.md, list nonexistent ghost-module.md, and state wrong count (7)
    const driftedList = [
      ...ALL_CANONICAL_SHARED_FILES.filter((f) => f !== "memory-read-contract.md"),
      "ghost-module.md",
    ];
    await writeFile(join(dir, "AGENTS.md"), renderAgentsMd(driftedList, 7), "utf8");

    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) => /AGENTS\.md does not list canonical shared module 'memory-read-contract\.md'/i.test(e)),
      `Expected missing canonical module in AGENTS.md error, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) => /AGENTS\.md lists nonexistent shared module 'ghost-module\.md'/i.test(e)),
      `Expected nonexistent module in AGENTS.md error, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) => /AGENTS\.md states 7 shared module\(s\), but shared\/ contains 9/i.test(e)),
      `Expected module count mismatch in AGENTS.md error, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches hardcoded LLM model strings in shared/ and skills/", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await writeFile(
      join(dir, "shared", "codex-harness.md"),
      "# Harness\nAlways run on gpt-5.4-codex.\n",
      "utf8",
    );
    await writeFile(
      join(dir, "skills", "swift-review", "references", "workflow.md"),
      [
        "# Workflow",
        renderSharedLinks(SKILL_SHARED_MAP["swift-review"], "shared/"),
        "Fallback to claude-opus or gemini-2.5.",
      ].join("\n"),
      "utf8",
    );
    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) => /Hardcoded model name.*shared\/codex-harness\.md/i.test(e)),
      `Expected hardcoded model error in shared/, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) => /Hardcoded model name.*skills\/swift-review\/references\/workflow\.md/i.test(e)),
      `Expected hardcoded model error in skills/, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches custom mcp.json, runtime/ files, and plugin.json mcpServers", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await writeFile(join(dir, "mcp.json"), "{}\n", "utf8");
    await mkdir(join(dir, "runtime"), { recursive: true });
    await writeFile(join(dir, "runtime", "server.ts"), "export {};\n", "utf8");
    await writeFile(
      join(dir, ".codex-plugin", "plugin.json"),
      JSON.stringify(
        {
          name: "swift-super-review",
          version: "2.0.0",
          skills: "./skills/",
          mcpServers: "./mcp.json",
          interface: {
            displayName: "Swift Super Review",
            logo: "./assets/logo.svg",
            composerIcon: "./assets/logo.svg",
          },
        },
        null,
        2,
      ) + "\n",
      "utf8",
    );

    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) => /Forbidden custom MCP\/runtime file shipped: mcp\.json/i.test(e)),
      `Expected mcp.json error, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) => /Forbidden custom MCP\/runtime file shipped: runtime\/server\.ts/i.test(e)),
      `Expected runtime/ error, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) => /must not declare mcpServers/i.test(e)),
      `Expected plugin.json mcpServers error, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches non-Swift language leaks", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await writeFile(
      join(dir, "shared", "version-gates.md"),
      "# Gates\nOptimize ClickHouse queries and Tokio runtimes.\n",
      "utf8",
    );
    await writeFile(
      join(dir, "skills", "swift-defects", "references", "workflow.md"),
      [
        "# Workflow",
        renderSharedLinks(SKILL_SHARED_MAP["swift-defects"], "shared/"),
        "Check Golang goroutines and Spring Boot beans.",
      ].join("\n"),
      "utf8",
    );

    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) => /Leftover non-Swift language reference.*shared\/version-gates\.md/i.test(e)),
      `Expected non-Swift error in shared/, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) =>
        /Leftover non-Swift language reference.*skills\/swift-defects\/references\/workflow\.md/i.test(e),
      ),
      `Expected non-Swift error in skills/, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches implicit invocation policy regressions and manifest version mismatches", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await writeFile(
      join(dir, "skills", "swift-review", "SKILL.md"),
      [
        "---",
        "name: swift-review",
        'description: "Missing disable-model-invocation."',
        "---",
        "# swift-review",
        "See [workflow](references/workflow.md).",
      ].join("\n"),
      "utf8",
    );
    await writeFile(
      join(dir, "skills", "swift-defects", "agents", "openai.yaml"),
      [
        "interface:",
        '  display_name: "swift-defects"',
        '  short_description: "Fixture"',
        '  default_prompt: "Use $swift-defects"',
        "policy:",
        "  allow_implicit_invocation: true",
      ].join("\n"),
      "utf8",
    );
    await writeFile(
      join(dir, ".agents", "plugins", "marketplace.json"),
      JSON.stringify(
        {
          name: "swift-super-review",
          version: "9.9.9",
          plugins: [{ name: "swift-super-review", source: { source: "local", path: "./" } }],
        },
        null,
        2,
      ),
      "utf8",
    );

    const result = await validatePlugin(dir);
    assert.ok(result.errors.some((e) => /must set 'disable-model-invocation: true'/i.test(e)));
    assert.ok(result.errors.some((e) => /must set 'policy\.allow_implicit_invocation: false'/i.test(e)));
    assert.ok(result.errors.some((e) => /marketplace\.json version mismatch/i.test(e)));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches machine-local /Users/... paths in shared/, skills/, README.md, and examples/", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await mkdir(join(dir, "examples"), { recursive: true });
    await writeFile(
      join(dir, "shared", "codex-harness.md"),
      "# Harness\nSee /Users/alice/projects/ios-app for details.\n",
      "utf8",
    );
    await writeFile(
      join(dir, "skills", "swift-review", "references", "workflow.md"),
      [
        "# Workflow",
        renderSharedLinks(SKILL_SHARED_MAP["swift-review"], "shared/"),
        "Read `/Users/bob/.codex/swift-craft/app/profile.md`.",
      ].join("\n"),
      "utf8",
    );
    await writeFile(
      join(dir, "README.md"),
      "# Readme\nClone to /Users/charlie/tools/swift-super-review.\n",
      "utf8",
    );
    await writeFile(
      join(dir, "examples", "taste-rules-example.md"),
      "# Example\nStored at /Users/dana/.codex/swift-craft/app/taste-rules.md.\n",
      "utf8",
    );

    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) => /Machine-local '\/Users\/\.\.\.' path found in shared\/codex-harness\.md/i.test(e)),
      `Expected /Users/ error in shared/, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) =>
        /Machine-local '\/Users\/\.\.\.' path found in skills\/swift-review\/references\/workflow\.md/i.test(e),
      ),
      `Expected /Users/ error in skills/, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) => /Machine-local '\/Users\/\.\.\.' path found in README\.md/i.test(e)),
      `Expected /Users/ error in README.md, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) =>
        /Machine-local '\/Users\/\.\.\.' path found in examples\/taste-rules-example\.md/i.test(e),
      ),
      `Expected /Users/ error in examples/, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches machine-local /Users/... paths and hardcoded models inside evals/", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await mkdir(join(dir, "evals", "04-test-case"), { recursive: true });
    await writeFile(
      join(dir, "evals", "04-test-case", "prompt.md"),
      "Read /Users/dev/project/taste-rules.md and check PR.diff.\n",
      "utf8",
    );
    await writeFile(
      join(dir, "evals", "04-test-case", "Sample.swift"),
      "// Generated with claude-sonnet on iOS 15\nstruct Sample {}\n",
      "utf8",
    );

    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) => /Machine-local '\/Users\/\.\.\.' path found in evals\/04-test-case\/prompt\.md/i.test(e)),
      `Expected /Users/ error in evals/, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) => /Hardcoded model name.*evals\/04-test-case\/Sample\.swift/i.test(e)),
      `Expected hardcoded model error in evals/, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches forbidden '// ❌' bad-code lines inside fenced Swift blocks across shared/, skills/, examples/, and README.md", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await mkdir(join(dir, "examples"), { recursive: true });
    await writeFile(
      join(dir, "shared", "project-memory.md"),
      "# Memory\n```swift\n// ❌ bad line\nlet x = 1\n```\n",
      "utf8",
    );
    await writeFile(
      join(dir, "skills", "swift-review", "references", "workflow.md"),
      [
        "# Workflow",
        renderSharedLinks(SKILL_SHARED_MAP["swift-review"], "shared/"),
        "```swift",
        "let y = 2 // ❌ avoid",
        "```",
      ].join("\n"),
      "utf8",
    );
    await writeFile(
      join(dir, "examples", "taste-rules-example.md"),
      "# Example\n```swift\n// ❌ anti-pattern\nstruct Bad {}\n```\n",
      "utf8",
    );
    await writeFile(
      join(dir, "README.md"),
      "# Readme\n```swift\n// ❌ forbidden snippet\nlet z = 3\n```\n",
      "utf8",
    );

    const result = await validatePlugin(dir);
    for (const rel of [
      "shared/project-memory.md",
      "skills/swift-review/references/workflow.md",
      "examples/taste-rules-example.md",
      "README.md",
    ]) {
      assert.ok(
        result.errors.some((e) => e.includes(`Forbidden '// ❌' bad-code line inside fenced Swift block in ${rel}`)),
        `Expected '// ❌' Swift block error in ${rel}, got: ${JSON.stringify(result.errors)}`,
      );
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches '// ❌' inside ```swift nested in a four-backtick ````markdown fence without flagging example links", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await mkdir(join(dir, "skills", "swift-review", "assets"), { recursive: true });
    await writeFile(
      join(dir, "skills", "swift-review", "references", "workflow.md"),
      [
        "# Workflow",
        renderSharedLinks(SKILL_SHARED_MAP["swift-review"], "shared/"),
        "See [template](../assets/memory-templates.md).",
      ].join("\n"),
      "utf8",
    );
    await writeFile(
      join(dir, "skills", "swift-review", "assets", "memory-templates.md"),
      [
        "# Memory Templates",
        "",
        "````markdown",
        "Example template with [fake link](not-a-real-file.md).",
        "```swift",
        "// ❌ forbidden nested snippet",
        "struct BadNestedExample {}",
        "```",
        "````",
        "",
      ].join("\n"),
      "utf8",
    );

    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) =>
        e.includes("Forbidden '// ❌' bad-code line inside fenced Swift block in skills/swift-review/assets/memory-templates.md"),
      ),
      `Expected nested '// ❌' Swift block error, got: ${JSON.stringify(result.errors)}`,
    );
    assert.equal(
      result.errors.some((e) => /Broken local markdown link.*not-a-real-file\.md/i.test(e)),
      false,
      `Example link inside four-backtick markdown fence should remain ignored, got: ${JSON.stringify(result.errors)}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator catches SKILL.md metadata.version mismatch and buildPlugin syncs it back", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await writeFile(
      join(dir, "skills", "swift-review", "SKILL.md"),
      [
        "---",
        "name: swift-review",
        'description: "Mismatched skill metadata version."',
        "disable-model-invocation: true",
        "metadata:",
        '  version: "0.0.1"',
        "---",
        "",
        "# swift-review",
        "See [workflow](references/workflow.md).",
        "",
      ].join("\n"),
      "utf8",
    );

    const mismatch = await validatePlugin(dir);
    assert.ok(
      mismatch.errors.some((e) =>
        /Skill 'swift-review' SKILL\.md metadata\.version mismatch \(expected 2\.0\.0, got 0\.0\.1\)/i.test(e),
      ),
      `Expected metadata.version mismatch error, got: ${JSON.stringify(mismatch.errors)}`,
    );

    await buildPlugin(dir);
    const synced = await validatePlugin(dir);
    assert.deepEqual(synced.errors, [], `Expected buildPlugin to sync metadata.version, got: ${synced.errors.join("; ")}`);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validator requires ~/.codex/swift-craft/ boundary documentation in swift-craft, swift-learn, and swift-profile-init", async () => {
  const dir = await createValidFixtureRepo();
  try {
    for (const skill of ["swift-craft", "swift-learn", "swift-profile-init"]) {
      const mapped = SKILL_SHARED_MAP[skill];
      await mkdir(join(dir, "skills", skill, "agents"), { recursive: true });
      await mkdir(join(dir, "skills", skill, "references"), { recursive: true });
      await writeFile(
        join(dir, "skills", skill, "SKILL.md"),
        [
          "---",
          `name: ${skill}`,
          'description: "Missing out-of-repo memory path."',
          "disable-model-invocation: true",
          "metadata:",
          '  version: "2.0.0"',
          "---",
          "",
          `# ${skill}`,
          "Writes config locally without documenting out-of-repo path.",
          "See [workflow](references/workflow.md).",
          "",
        ].join("\n"),
        "utf8",
      );
      await writeFile(
        join(dir, "skills", skill, "references", "workflow.md"),
        `# Workflow\n${renderSharedLinks(mapped, "shared/")}\n`,
        "utf8",
      );
      await writeFile(
        join(dir, "skills", skill, "agents", "openai.yaml"),
        [
          "interface:",
          `  display_name: "${skill}"`,
          '  short_description: "Fixture skill"',
          `  default_prompt: "Use $${skill}"`,
          "policy:",
          "  allow_implicit_invocation: false",
          "",
        ].join("\n"),
        "utf8",
      );
    }

    await buildPlugin(dir);
    const result = await validatePlugin(dir);
    for (const skill of ["swift-craft", "swift-learn", "swift-profile-init"]) {
      assert.ok(
        result.errors.some((e) =>
          new RegExp(`Skill '${skill}' SKILL\\.md must document zero-footprint local memory path '~\\/\\.codex\\/swift-craft\\/'`).test(e),
        ),
        `Expected out-of-repo memory error for ${skill}, got: ${JSON.stringify(result.errors)}`,
      );
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validate CLI exits non-zero when --root points to a broken fixture", async () => {
  const dir = await createValidFixtureRepo();
  try {
    await writeFile(join(dir, "mcp.json"), "{}\n", "utf8");
    await assert.rejects(
      execFileAsync(process.execPath, [join(ROOT, "scripts", "validate.ts"), "--root", dir]),
      (err: unknown) => {
        const procErr = err as { code?: number; stderr?: string };
        return procErr.code === 1 && /Validation failed/.test(procErr.stderr ?? "");
      },
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
