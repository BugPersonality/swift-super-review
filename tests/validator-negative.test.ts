import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { buildPlugin } from "../scripts/build.ts";
import { validatePlugin } from "../scripts/validate.ts";

const execFileAsync = promisify(execFile);
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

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
    JSON.stringify({ name: "swift-super-review", version: "1.0.0" }, null, 2) + "\n",
    "utf8",
  );
  await writeFile(
    join(dir, ".codex-plugin", "plugin.json"),
    JSON.stringify(
      {
        name: "swift-super-review",
        version: "1.0.0",
        skills: "./skills/",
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
  await writeFile(
    join(dir, ".agents", "plugins", "marketplace.json"),
    JSON.stringify(
      {
        name: "swift-super-review",
        version: "1.0.0",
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
  await writeFile(join(dir, "shared", "version-gates.md"), "# Version Gates\nStrict iOS 15 lock.\n", "utf8");
  await writeFile(join(dir, "shared", "codex-harness.md"), "# Harness\nInherit session model.\n", "utf8");

  for (const skill of ["swift-review", "swift-defects"]) {
    await writeFile(
      join(dir, "skills", skill, "SKILL.md"),
      [
        "---",
        `name: ${skill}`,
        'description: "Swift-only test fixture skill."',
        "disable-model-invocation: true",
        "metadata:",
        '  version: "1.0.0"',
        "---",
        "",
        `# ${skill}`,
        "See [workflow](references/workflow.md) and [gates](references/shared/version-gates.md).",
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
      "# Workflow\nCheck [harness](shared/codex-harness.md).\n",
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
      "# Workflow\nLeak [other skill](../../swift-defects/SKILL.md).\n",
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
      "# Workflow\nBroken [missing](lenses/nonexistent.md).\n",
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
      "# Workflow\nFallback to claude-opus or gemini-2.5.\n",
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
          version: "1.0.0",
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
      "# Workflow\nCheck Golang goroutines and Spring Boot beans.\n",
      "utf8",
    );

    const result = await validatePlugin(dir);
    assert.ok(
      result.errors.some((e) => /Leftover non-Swift language reference.*shared\/version-gates\.md/i.test(e)),
      `Expected non-Swift error in shared/, got: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(
      result.errors.some((e) => /Leftover non-Swift language reference.*skills\/swift-defects\/references\/workflow\.md/i.test(e)),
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
      "# Workflow\nRead `/Users/bob/.codex/swift-craft/app/profile.md`.\n",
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
        "See [workflow](references/workflow.md) and [gates](references/shared/version-gates.md).",
        "",
      ].join("\n"),
      "utf8",
    );

    const mismatch = await validatePlugin(dir);
    assert.ok(
      mismatch.errors.some((e) =>
        /Skill 'swift-review' SKILL\.md metadata\.version mismatch \(expected 1\.0\.0, got 0\.0\.1\)/i.test(e),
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
          '  version: "1.0.0"',
          "---",
          "",
          `# ${skill}`,
          "Writes config locally without documenting out-of-repo path.",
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
