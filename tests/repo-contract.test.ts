import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cp, lstat, mkdir, mkdtemp, readdir, readFile, readlink, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test, { type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { buildPlugin, SKILL_SHARED_MAP } from "../scripts/build.ts";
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

const REVIEW_SKILLS = [
  "swift-review",
  "swift-defects",
  "swift-design",
  "swift-perf",
  "swift-tests",
];

const EXPECTED_SHARED_FILES = [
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
const LEGACY_BUZZWORD_RE = /\b(?:ETH Zurich|Pink Elephant|ACE Micro-Delta|CMI Conflict Check|Senior Sniff Test|Self-Conditioning)\b/i;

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

function assertNoBadSwiftComments(content: string, label: string, requireAtLeastOne = false): void {
  const swiftBlocks = [...content.matchAll(/```swift\n([\s\S]*?)```/g)].map((m) => m[1]);
  if (requireAtLeastOne) {
    assert.ok(swiftBlocks.length > 0, `${label} should include positive Swift examples`);
  }
  for (const block of swiftBlocks) {
    assert.equal(
      /\/\/\s*❌/.test(block),
      false,
      `${label} must not embed '// ❌' bad-code lines inside fenced Swift snippets`,
    );
  }
}

async function buildCopy(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "plugin-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const path of ["package.json", "skills", "shared", ".agents", ".codex-plugin"]) {
    await cp(join(ROOT, path), join(dir, path), { recursive: true });
  }
  return dir;
}

test("real repo validates before build and matches selective SKILL_SHARED_MAP sync", async t => {
  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8")) as { version: string };
  const buildResult = await buildPlugin(await buildCopy(t));
  assert.equal(buildResult.version, pkg.version);
  assert.deepEqual(buildResult.skillsUpdated, EXPECTED_SKILLS);
  assert.deepEqual(buildResult.sharedFiles, EXPECTED_SHARED_FILES);

  const validateResult = await validatePlugin(ROOT);
  assert.deepEqual(validateResult.errors, [], `Validation errors:\n${validateResult.errors.join("\n")}`);
  assert.deepEqual(validateResult.skillsChecked, EXPECTED_SKILLS);
  assert.equal(validateResult.sharedFilesCount, EXPECTED_SHARED_FILES.length);

  // Verify expected SKILL_SHARED_MAP cardinalities (3 / 5 / 8)
  assert.equal(SKILL_SHARED_MAP["swift-learn"].length, 3);
  assert.equal(SKILL_SHARED_MAP["swift-profile-init"].length, 3);
  assert.equal(SKILL_SHARED_MAP["swift-craft"].length, 5);
  for (const reviewSkill of REVIEW_SKILLS) {
    assert.equal(SKILL_SHARED_MAP[reviewSkill].length, 8, `${reviewSkill} should map 8 shared modules`);
  }

  // Verify selective byte-for-byte identical sync per skill and zero unmapped files
  for (const skill of EXPECTED_SKILLS) {
    const expectedForSkill = [...SKILL_SHARED_MAP[skill]].sort();
    assert.deepEqual(buildResult.syncedBySkill[skill], expectedForSkill);

    const skillSharedDir = join(ROOT, "skills", skill, "references", "shared");
    const entries = (await readdir(skillSharedDir, { withFileTypes: true }))
      .filter((e) => e.isFile())
      .map((e) => e.name)
      .sort();
    assert.deepEqual(entries, expectedForSkill, `Unexpected or unmapped shared files in ${skill}`);

    for (const fileName of expectedForSkill) {
      const canonical = await readFile(join(ROOT, "shared", fileName));
      const synced = await readFile(join(skillSharedDir, fileName));
      assert.ok(canonical.equals(synced), `Shared file drift in ${skill}/references/shared/${fileName}`);
    }
  }
});

test("CLI entrypoints build a temporary copy and validate the unmodified repo", async t => {
  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8")) as { version: string };

  const buildRun = await execFileAsync(process.execPath, [join(ROOT, "scripts", "build.ts"), "--root", await buildCopy(t)], {
    cwd: ROOT,
  });
  assert.match(
    buildRun.stdout,
    new RegExp(
      `Built swift-super-review ${pkg.version.replace(/\./g, "\\.")}: synced 9 shared module\\(s\\) selectively into 8 skill\\(s\\)`,
    ),
  );

  const validateRun = await execFileAsync(process.execPath, [join(ROOT, "scripts", "validate.ts")], {
    cwd: ROOT,
  });
  assert.match(validateRun.stdout, /Validated 8 skill\(s\).*and 9 shared module\(s\): 0 errors\./);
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
  assert.deepEqual(pluginJson.interface?.capabilities, ["Read", "Write"]);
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

test("all 8 skills satisfy invocation safety, single-line concise description, frontmatter, openai.yaml, and workflow.md", async () => {
  const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8")) as { version: string };

  for (const skill of EXPECTED_SKILLS) {
    const skillDir = join(ROOT, "skills", skill);
    const skillMd = await readFile(join(skillDir, "SKILL.md"), "utf8");
    const fm = parseFrontmatter(skillMd);

    assert.equal(fm.name, skill, `${skill}/SKILL.md frontmatter name mismatch`);
    assert.equal(typeof fm.description, "string");
    const desc = (fm.description as string).trim();
    assert.ok(desc.length > 10 && desc.length <= 220, `${skill}/SKILL.md description should be concise (got ${desc.length} chars)`);
    assert.equal(desc.includes("\n"), false, `${skill}/SKILL.md description must be single-line`);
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

test("shared instruction contracts enforce model inheritance, Russian output, adapted perf/tests sections, target lock, and Phase 0 packets", async () => {
  const harness = await readFile(join(ROOT, "shared", "codex-harness.md"), "utf8");
  assert.match(harness, /NEVER hardcode a model identifier/i);
  assert.match(harness, /inherit the user's active Codex session model and reasoning effort/i);
  assert.match(harness, /Host-Gating/i);
  assert.match(harness, /batch Readers in waves/i);
  assert.match(harness, /Review → Follow-up Edit/i);
  assert.match(harness, /strictly sequentially/i);
  assert.match(harness, /Ограниченный режим/);

  const output = await readFile(join(ROOT, "shared", "output-contract.md"), "utf8");
  assert.match(output, /Default output language:\s*Russian/i);
  assert.match(output, /### 1\. Блокеры/);
  assert.match(output, /### 2\. Выдумки AI/);
  assert.match(output, /### 3\. Гигиена View/);
  assert.match(output, /### 4\. Требует подтверждения/);
  assert.match(output, /Adapted Sections for `\$swift-perf`/);
  assert.match(output, /### 1\. Блокеры производительности/);
  assert.match(output, /### 4\. Требует профилирования в Instruments \/ подтверждения/);
  assert.match(output, /Adapted Sections for `\$swift-tests`/);
  assert.match(output, /### 1\. Ложно-зелёные тесты и блокеры платформы/);
  assert.match(output, /unverified_sources/);
  assert.match(output, /Anti-Sycophancy/i);
  assert.match(output, /Batch Inline Learning Footer/i);

  const gates = await readFile(join(ROOT, "shared", "version-gates.md"), "utf8");
  assert.match(gates, /Strict iOS 15–16 Lock/i);
  assert.match(gates, /onGeometryChange.*\(T\) -> Void.*iOS 18\+.*iOS 16\+/);
  assert.match(gates, /onGeometryChange.*\(T, T\) -> Void.*iOS 18\+.*iOS 18\+/);
  assert.match(gates, /onScrollGeometryChange.*\(T, T\) -> Void.*iOS 18\+.*iOS 18\+/);
  assert.match(gates, /clipShape.*RoundedRectangle.*iOS 13\+/);
  assert.match(gates, /iOS 27\+ SDK.*launched on iOS 27\+.*older deployment/);
  const lens = await readFile(join(ROOT, "skills/swift-review/references/lenses/view-hygiene-and-style.md"), "utf8");
  assert.match(lens, /VoiceOver/);
  assert.match(lens, /Dynamic Type and adaptive layout/);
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
  assert.match(phase0, /unverified_sources/);
  assert.match(phase0, /git_index_status/);
  assert.match(phase0, /active_rules_inline/);
  assert.match(phase0, /local_memory_path/);
  assert.match(phase0, /auto_verify_tools/);
  assert.match(phase0, /build_sdk/);
  assert.match(phase0, /swift_compiler/);
  assert.match(phase0, /git-common-dir/);

  for (const sharedFile of EXPECTED_SHARED_FILES) {
    const content = await readFile(join(ROOT, "shared", sharedFile), "utf8");
    assert.equal(
      LEGACY_BUZZWORD_RE.test(content),
      false,
      `shared/${sharedFile} must not contain obsolete v1.x buzzwords`,
    );
    assertNoBadSwiftComments(content, `shared/${sharedFile}`);
  }
});

test("memory contracts share exact git-common-dir discovery, unified read/write precedence, semantic schema, and zero-footprint rules", async () => {
  const readContract = await readFile(join(ROOT, "shared", "memory-read-contract.md"), "utf8");
  assert.match(readContract, /~\/\.codex\/swift-craft\/<project-slug>\//);
  assert.match(readContract, /<BASE>-<HASH6>/);
  assert.match(readContract, /identical read and write precedence/i);
  assert.match(readContract, /active_rules_inline/);
  assert.match(readContract, /full untruncated text/i);
  assert.match(readContract, /int32.*never.*overrides|never.*overrides DesignSystem/i);
  assert.match(readContract, /Batch Inline Learning Footer/i);
  assert.match(readContract, /Из правки → Принцип/);
  assert.match(readContract, /3rd-Widget Test/i);
  assert.match(readContract, /planned roles before files exist/);
  assert.match(readContract, /Keep legacy exceptions within their documented scope/);
  assert.match(readContract, /specific approved exception/);
  assert.match(readContract, /да \/ 1,2 \/ нет/);

  const projectMemory = await readFile(join(ROOT, "shared", "project-memory.md"), "utf8");
  assert.match(projectMemory, /~\/\.codex\/swift-craft\/<project-slug>\//);
  assert.match(projectMemory, /Zero-Footprint Guarantee/i);
  assert.match(projectMemory, /identical precedence on read and write|identical for read and write/i);
  assert.match(projectMemory, /<BASE>-<HASH6>/);
  assert.match(projectMemory, /3rd-Widget Test/i);
  assert.match(projectMemory, /\*\*`?Scope:`?\*\*/);
  assert.match(projectMemory, /\*\*`?Rule:`?\*\*/);
  assert.match(projectMemory, /\*\*`?Boundary:`?\*\*/);
  assert.match(projectMemory, /\*\*`?Anchor:`?\*\*/);
  assert.match(projectMemory, /Pitfall:/);
  assert.match(projectMemory, /Level 1.*Hard Target Lock/i);

  for (const memoryFile of ["profile.md", "exemplars.md", "taste-rules.md", "components-index.md", "gotchas.md"]) {
    assert.ok(projectMemory.includes(memoryFile), `shared/project-memory.md missing ${memoryFile}`);
    assert.ok(readContract.includes(memoryFile), `shared/memory-read-contract.md missing ${memoryFile}`);
  }
  for (const tag of CANONICAL_TASTE_TAGS) {
    assert.ok(projectMemory.includes(tag), `shared/project-memory.md missing canonical tag ${tag}`);
  }
});

test("Blind Challenger and Finding Template enforce plausibility, collateral damage, two-sided memory, short-circuit, and single-shot audit", async () => {
  const challenger = await readFile(join(ROOT, "shared", "challenger-core.md"), "utf8");
  assert.match(challenger, /External Input Plausibility/i);
  assert.match(challenger, /Code Trace ≠ Proven Product Requirement/i);
  assert.match(challenger, /Fix Collateral Damage/i);
  assert.match(challenger, /Two-Sided Memory/i);
  assert.match(challenger, /Claim and Fix Sketch independently/);
  assert.match(challenger, /Line 3 evaluates only the fix/);
  assert.match(challenger, /verified.*evidence.*needs-decision/);
  const output = await readFile(join(ROOT, "shared/output-contract.md"), "utf8");
  assert.match(output, /Keep each `stands`.*rejected/);
  assert.match(output, /Never print rejected advice/);
  assert.match(challenger, /Short-circuit on first decisive `falls`/i);
  assert.match(challenger, /Single-shot immutable dispatch/i);
  assert.match(challenger, /Audited inputs:/);
  assert.match(challenger, /dispatch=single-shot/);
  assert.match(challenger, /unverified_sources/);
  assert.match(challenger, /active_rules_inline/);

  for (const verdict of ["`stands`", "`falls`", "`tradeoff`", "`disputed`", "`no verdict`"]) {
    assert.ok(challenger.includes(verdict), `challenger-core.md missing verdict ${verdict}`);
  }

  const template = await readFile(join(ROOT, "shared", "finding-template.md"), "utf8");
  assert.match(template, /Audited inputs:/);
  assert.match(template, /dispatch=single-shot/);
  assert.match(template, /Short-Circuit Notation/i);
  assert.match(template, /Fix Sketch status:.*verified.*rejected.*needs-decision/);
  assert.match(template, /active_rules_inline/);
  assert.match(template, /unverified_sources/);
  for (const verdict of ["`stands`", "`falls`", "`tradeoff`", "`disputed`", "`no verdict`"]) {
    assert.ok(template.includes(verdict), `finding-template.md missing verdict ${verdict}`);
  }
});

test("$swift-learn enforces 6 lazy modes (including rebuild), author-only git log, semantic schema, and ~/.codex/swift-craft/-only writes", async () => {
  const learnDir = join(ROOT, "skills", "swift-learn");
  const expectedLearnFiles = [
    "SKILL.md",
    "references/workflow.md",
    "references/distillation-rubric.md",
    "references/modes/bootstrap.md",
    "references/modes/from-diff.md",
    "references/modes/from-mr.md",
    "references/modes/note.md",
    "references/modes/compact.md",
    "references/modes/rebuild.md",
    "assets/memory-templates.md",
  ];
  for (const rel of expectedLearnFiles) {
    assert.equal(await exists(join(learnDir, rel)), true, `Missing skills/swift-learn/${rel}`);
  }

  const skillMd = await readFile(join(learnDir, "SKILL.md"), "utf8");
  const workflow = await readFile(join(learnDir, "references", "workflow.md"), "utf8");
  const rubric = await readFile(join(learnDir, "references", "distillation-rubric.md"), "utf8");
  const bootstrap = await readFile(join(learnDir, "references", "modes", "bootstrap.md"), "utf8");
  const rebuild = await readFile(join(learnDir, "references", "modes", "rebuild.md"), "utf8");
  const templates = await readFile(join(learnDir, "assets", "memory-templates.md"), "utf8");

  assert.match(skillMd, /~\/\.codex\/swift-craft\/<project-slug>\//);
  assert.match(skillMd, /strictly read-only|Zero-footprint write boundary/i);
  assert.match(skillMd, /Explicit confirmation gate/i);
  for (const mode of ["`from-diff`", "`from-mr`", "`bootstrap`", "`note`", "`compact`", "`rebuild`"]) {
    assert.ok(skillMd.includes(mode), `swift-learn/SKILL.md missing mode ${mode}`);
    assert.ok(workflow.includes(mode), `swift-learn/references/workflow.md missing mode ${mode}`);
  }

  assert.match(workflow, /<BASE>-<HASH6>.*phase0-profile/);
  assert.match(bootstrap, /git log --author=/);
  assert.match(rebuild, /git log --author=/);
  assert.match(rebuild, /Было → Стало|Из правки → Принцип/);
  const note = await readFile(join(learnDir, "references/modes/note.md"), "utf8");
  assert.match(note, /component or exemplar.*symbol\/path.*project memory format/);
  assert.match(templates, /## 4\. `gotchas\.md`[\s\S]*Scope:.*Rule:.*Boundary:/);
  assert.match(rebuild, /~\/\.codex\/swift-craft\/<project-slug>\//);

  assert.match(rubric, /3rd-Widget Test/i);
  assert.match(rubric, /Из правки → Принцип/);
  assert.match(rubric, /\*\*Scope:\*\*/);
  assert.match(rubric, /\*\*Rule:\*\*/);
  assert.match(rubric, /\*\*Boundary:\*\*/);
  assert.match(rubric, /\*\*Anchor:\*\*/);
  assert.match(rubric, /Pitfall:/);
  assert.equal(LEGACY_BUZZWORD_RE.test(rubric), false, "distillation-rubric.md must not contain obsolete v1.x buzzwords");
  for (const tag of CANONICAL_TASTE_TAGS) {
    assert.ok(rubric.includes(tag), `distillation-rubric.md missing canonical tag ${tag}`);
  }

  assertNoBadSwiftComments(templates, "skills/swift-learn/assets/memory-templates.md", true);
  assertNoBadSwiftComments(rubric, "skills/swift-learn/references/distillation-rubric.md", true);
});

test("$swift-profile-init defaults to ~/.codex/swift-craft/ with zero footprint and worktree-safe resolution", async () => {
  const initDir = join(ROOT, "skills", "swift-profile-init");
  const skillMd = await readFile(join(initDir, "SKILL.md"), "utf8");
  const workflow = await readFile(join(initDir, "references", "workflow.md"), "utf8");

  assert.match(skillMd, /~\/\.codex\/swift-craft\/<project-slug>\/profile\.md/);
  assert.match(skillMd, /zero-footprint/i);
  assert.match(skillMd, /--in-repo/);
  assert.match(skillMd, /\.super-review\/profile\.md/);
  assert.match(skillMd, /explicit user approval/i);
  assert.match(skillMd, /passes `--in-repo` and confirms/);

  assert.match(workflow, /~\/\.codex\/swift-craft\/<project-slug>\/profile\.md/);
  assert.match(workflow, /--in-repo/);
  assert.match(workflow, /<BASE>-<HASH6>.*phase0-profile/);
  assert.match(workflow, /zero files or edits in the work repository|untouched unless `--in-repo`/i);
});

test("$swift-craft enforces thin router, lazy stages, Zero-Code Plan, Hard Spec Gate, Staged/Direct, SWIFT_CRAFT_STUB, Tier 1/2, Gate 2/3, Stage 4, and Step 5", async () => {
  const craftDir = join(ROOT, "skills", "swift-craft");
  const expectedCraftFiles = [
    "SKILL.md",
    "references/workflow.md",
    "references/spec-gate-template.md",
    "references/self-check.md",
    "references/stages/plan.md",
    "references/stages/scaffold.md",
    "references/stages/implement.md",
    "references/stages/verify.md",
  ];
  for (const rel of expectedCraftFiles) {
    assert.equal(await exists(join(craftDir, rel)), true, `Missing skills/swift-craft/${rel}`);
  }

  const skillMd = await readFile(join(craftDir, "SKILL.md"), "utf8");
  const workflow = await readFile(join(craftDir, "references", "workflow.md"), "utf8");
  const plan = await readFile(join(craftDir, "references", "stages", "plan.md"), "utf8");
  const scaffold = await readFile(join(craftDir, "references", "stages", "scaffold.md"), "utf8");
  const implement = await readFile(join(craftDir, "references", "stages", "implement.md"), "utf8");
  const verify = await readFile(join(craftDir, "references", "stages", "verify.md"), "utf8");
  const specGate = await readFile(join(craftDir, "references", "spec-gate-template.md"), "utf8");
  const selfCheck = await readFile(join(craftDir, "references", "self-check.md"), "utf8");

  assert.match(skillMd, /~\/\.codex\/swift-craft\/<project-slug>\//);
  assert.match(skillMd, /Hard Spec Gate Lock/i);
  assert.match(skillMd, /Hard iOS Target Lock/i);
  assert.match(skillMd, /Staged/);
  assert.match(skillMd, /Direct/);

  // Thin router links all 4 stages and host-gates harness
  assert.ok(workflow.split("\n").length <= 50, "swift-craft/references/workflow.md must remain a thin stage router");
  for (const stageLink of ["stages/plan.md", "stages/scaffold.md", "stages/implement.md", "stages/verify.md"]) {
    assert.ok(workflow.includes(stageLink), `swift-craft/references/workflow.md missing ${stageLink}`);
  }
  assert.match(workflow, /codex-harness\.md/);
  assert.match(workflow, /freehand-harness\.md/);

  // Stage 1: Zero-Code Plan + Hard Spec Gate + Split Reuse + Topology
  assert.match(plan, /Zero-Code Plan/i);
  assert.match(plan, /Hard Spec Gate/i);
  assert.match(plan, /active_rules_inline/);
  assert.match(plan, /unverified_sources/);
  assert.match(plan, /git_index_status/);
  assert.match(plan, /Data \/ Mapper \/ Model/i);
  assert.match(plan, /Visual Renderer/i);
  for (const stage of [plan, workflow, scaffold, implement, verify, selfCheck]) {
    assert.match(stage, /project_patterns/);
  }
  assert.match(plan, /second local implementation/);
  assert.match(plan, /extensions and factories.*components-index/);
  assert.match(plan, /membership, imports, visibility/);
  assert.match(implement, /Reopen.*example.*consumer.*Direct/);
  assert.match(verify, /missed equivalents.*absent from the component index/);
  assert.match(specGate, /Как принято в модуле/);
  assert.match(plan, /`Staged`/);
  assert.match(plan, /`Direct`/);

  assert.match(specGate, /НЕ трогаем/);
  assert.match(specGate, /НЕ выдумываем/);
  assert.match(specGate, /Переиспользуем готовое/);
  assert.match(specGate, /unverified_sources/);
  assert.match(specGate, /Hard Stop/i);

  // Stage 2: SWIFT_CRAFT_STUB + Gate 2 baseline comparison + no swiftlint on stubs
  assert.match(scaffold, /SWIFT_CRAFT_STUB/);
  assert.match(scaffold, /baseline and last checkpoint/);
  assert.doesNotMatch(scaffold, /Revert or resolve/);
  assert.match(workflow, /git ls-files --stage -z.*--untracked-files=all.*SHA-256/);
  assert.match(workflow, /Never roll back unknown changes/);
  assert.doesNotMatch(workflow + plan + skillMd, /skip-gate/);
  assert.match(verify, /Stage 3 implementer/);
  assert.match(verify, /counterexample tried.*met.*failed.*unverified/);
  assert.match(verify, /Compare reviewed hashes/);
  assert.match(implement, /Acceptance evidence/);
  assert.match(implement, /Targeted verification/);
  assert.match(workflow, /If interrupted/);
  assert.match(verify, /all of Gate 3.*fresh read-only Stage 4/);
  assert.match(implement, /only newly introduced violations/);
  assert.match(scaffold, /Do NOT run `swiftlint` on Stage 2 stubs/i);

  // Stage 3: Tier 1 Interface Amendments + Tier 2 BLOCKED + Gate 3 Zero-Stub & file-scoped linters + Direct Rework
  assert.match(implement, /Interface Amendments:/);
  assert.match(implement, /BLOCKED:/);
  assert.match(implement, /Diff-scoped Zero-Stub check/i);
  assert.match(implement, /SWIFT_CRAFT_STUB/);
  assert.match(implement, /auto_verify_tools/);
  assert.match(implement, /Direct Rework Loop/i);
  assert.match(implement, /anti-sycophancy/i);

  // Stage 4 & Step 5: Fresh Read-Only Reviewer + Caveats + Verified/Not Verified + #Preview + Batch Inline Learning Footer
  assert.match(verify, /Fresh Read-Only Reviewer/i);
  assert.match(verify, /zero author rationale/i);
  assert.match(verify, /Проверено \/ Не проверено/);
  assert.match(verify, /#Preview/);
  assert.match(verify, /Batch Inline Learning Footer/i);
  assert.match(verify, /git status --short/);

  // Self-check invariants
  assert.match(selfCheck, /Zero APIs above `ios_min`/i);
  assert.match(selfCheck, /active_rules_inline/);
  assert.match(selfCheck, /Golden Exemplar/i);
  assert.match(selfCheck, /Deletion Test/i);
  assert.match(selfCheck, /@LossyArray/);
  assert.equal(LEGACY_BUZZWORD_RE.test(selfCheck), false);
});

test("all 5 review skills unify memory-read-contract, active_rules_inline, post-review guardrails, and BDUI list granularity", async () => {
  for (const skill of REVIEW_SKILLS) {
    const workflow = await readFile(join(ROOT, "skills", skill, "references", "workflow.md"), "utf8");
    assert.match(workflow, /memory-read-contract\.md/, `${skill} must reference memory-read-contract.md`);
    assert.match(workflow, /active_rules_inline/, `${skill} must embed active_rules_inline`);
    assert.match(workflow, /unverified_sources/, `${skill} must track unverified_sources`);
    assert.match(workflow, /git_index_status/, `${skill} must track git_index_status`);
    assert.match(workflow, /separate Claim verdict and Fix Sketch status/);
    assert.match(workflow, /Audited inputs:/, `${skill} must require Challenger Audited inputs header`);
    assert.match(workflow, /Batch Inline Learning Footer/i, `${skill} must include Batch Inline Learning Footer`);
    assert.match(workflow, /Anti-sycophancy/i, `${skill} must enforce anti-sycophancy root-invariant protection`);
    assert.match(workflow, /Review → Follow-up Edit/i, `${skill} must enforce Review → Edit transition`);
    assert.match(workflow, /codex-harness\.md/, `${skill} must link codex-harness.md`);
    assert.match(workflow, /freehand-harness\.md/, `${skill} must link freehand-harness.md`);
    assert.equal(LEGACY_BUZZWORD_RE.test(workflow), false, `${skill}/references/workflow.md must not contain obsolete buzzwords`);
  }

  // Adapted report section routing in $swift-perf and $swift-tests
  const perfWorkflow = await readFile(join(ROOT, "skills", "swift-perf", "references", "workflow.md"), "utf8");
  assert.match(perfWorkflow, /\$swift-perf.*adapted sections/i);

  const testsWorkflow = await readFile(join(ROOT, "skills", "swift-tests", "references", "workflow.md"), "utf8");
  assert.match(testsWorkflow, /\$swift-tests.*adapted sections/i);

  // BDUI list granularity (@LossyArray + UNKNOWN extra state vs required root invariant)
  for (const rel of [
    "skills/swift-review/references/zones/bdui.md",
    "skills/swift-review/references/lenses/ai-slop-and-scope.md",
    "skills/swift-defects/references/lenses/bdui-and-data-boundaries.md",
    "skills/swift-design/references/lenses/ai-overengineering-deletion.md",
  ]) {
    const content = await readFile(join(ROOT, rel), "utf8");
    assert.match(content, /@LossyArray/, `${rel} must cover @LossyArray lossy list granularity`);
    assert.match(content, /UNKNOWN/, `${rel} must distinguish forward-compatible UNKNOWN extra enum state`);
    assert.match(content, /mapped\.count == raw\.count/, `${rel} must flag whole-widget count-equality bailouts`);
  }

  // Split Data/Mapper vs Visual Renderer reuse
  for (const rel of [
    "skills/swift-review/references/lenses/reuse-and-blast-radius.md",
    "skills/swift-design/references/lenses/reuse-and-shared-blast-radius.md",
  ]) {
    const content = await readFile(join(ROOT, rel), "utf8");
    assert.match(content, /Data\s*\/\s*Mapper/i, `${rel} must evaluate Data/Mapper reuse separately`);
    assert.match(content, /Visual Renderer/i, `${rel} must evaluate Visual Renderer reuse separately`);
  }
});

test("examples/taste-rules-example.md uses semantic Scope/Rule/Boundary/Anchor format with positive Swift snippets", async () => {
  const examplePath = join(ROOT, "examples", "taste-rules-example.md");
  assert.equal(await exists(examplePath), true, "Missing examples/taste-rules-example.md");

  const content = await readFile(examplePath, "utf8");
  assert.match(content, /~\/\.codex\/swift-craft\/<project-slug>\/taste-rules\.md/);
  assert.match(content, /\*\*Scope:\*\*/);
  assert.match(content, /\*\*Rule:\*\*/);
  assert.match(content, /\*\*Boundary:\*\*/);
  assert.match(content, /\*\*Anchor:\*\*/);
  assert.ok(content.includes("[dto]"), "taste-rules-example.md must include [dto] section");
  assert.match(content, /private extension\s+\w+Response/);
  for (const tag of ["[bdui-widget]", "[swiftui-view]", "[reuse]", "[scope]"]) {
    assert.ok(content.includes(tag), `taste-rules-example.md should include ${tag} section`);
  }
  assertNoBadSwiftComments(content, "examples/taste-rules-example.md", true);
  assert.equal(
    PERSONAL_HOME_PATH_RE.test(content),
    false,
    "examples/taste-rules-example.md must not contain machine-local /Users/<user>/ paths",
  );
  assert.equal(LEGACY_BUZZWORD_RE.test(content), false);
});

test("README documents v2.0.0 architecture, all 8 skills, rebuild, staged craft, manifests, examples, and zero /Users/ paths", async () => {
  const readme = await readFile(join(ROOT, "README.md"), "utf8");

  assert.ok(readme.includes(".codex-plugin/plugin.json"));
  assert.ok(readme.includes("$swift-super-review:swift-review"));
  assert.ok(readme.includes(".agents/plugins/marketplace.json"));
  assert.ok(readme.includes("Swift Super Review"));
  assert.ok(readme.includes("~/.codex/swift-craft/<project-slug>/"));
  assert.ok(readme.includes("npm run build"));
  assert.ok(readme.includes("npm run validate"));
  assert.ok(readme.includes("npm test"));
  assert.ok(readme.includes("$swift-learn rebuild"));
  assert.ok(readme.includes("Scope / Rule / Boundary / Anchor"));
  assert.ok(readme.includes("Batch Inline Learning Footer"));
  assert.ok(readme.includes("Staged") && readme.includes("Direct"));
  assert.equal(
    PERSONAL_HOME_PATH_RE.test(readme),
    false,
    "README.md must not contain machine-local /Users/<user>/ paths",
  );
  assert.equal(LEGACY_BUZZWORD_RE.test(readme), false);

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

test("all 5 evaluation fixtures exist with prompt, expected rubric, PR.diff, and Package.swift", async () => {
  const evalsReadmePath = join(ROOT, "evals", "README.md");
  assert.equal(await exists(evalsReadmePath), true);
  const evalsReadme = await readFile(evalsReadmePath, "utf8");

  const expectedEvalDirs = [
    "01-ios15-target-lock",
    "02-ai-slop-reuse-blast-radius",
    "03-view-hygiene-bdui-hybrid",
    "04-memory-resolution-and-semantic-principles",
    "05-challenger-plausibility-and-lossy-list",
  ];

  for (const evalDir of expectedEvalDirs) {
    assert.ok(evalsReadme.includes(evalDir), `evals/README.md must document ${evalDir}`);
    const base = join(ROOT, "evals", evalDir);
    assert.equal(await exists(join(base, "prompt.md")), true, `Missing prompt.md in evals/${evalDir}`);
    assert.equal(await exists(join(base, "expected.md")), true, `Missing expected.md in evals/${evalDir}`);
    assert.equal(await exists(join(base, "PR.diff")), true, `Missing PR.diff in evals/${evalDir}`);
    assert.equal(await exists(join(base, "Package.swift")), true, `Missing Package.swift in evals/${evalDir}`);
  }

  assert.equal(
    await exists(join(ROOT, "evals", "04-memory-resolution-and-semantic-principles", "memory-fixture", "taste-rules.md")),
    true,
    "Eval 04 must include memory-fixture/taste-rules.md",
  );
  assert.equal(
    await exists(join(ROOT, "evals", "05-challenger-plausibility-and-lossy-list", "docs", "ffd-help-list.md")),
    true,
    "Eval 05 must include docs/ffd-help-list.md",
  );
});

test("FreeHand dual-harness adapter (including sequential craft workers) and scripts/install.sh work cleanly", async () => {
  const fh = await readFile(join(ROOT, "shared", "freehand-harness.md"), "utf8");
  assert.match(fh, /freehand login/i);
  assert.match(fh, /~\/\.freehand\/skills\//);
  assert.match(fh, /~\/\.codex\/swift-craft\/<project-slug>\//);
  assert.match(fh, /freehand -p/);
  assert.match(fh, /baseline content, index and last checkpoint/);
  assert.match(fh, /NEVER hardcode a model identifier/i);
  assert.match(fh, /without a built-in sandbox/i);
  assert.match(fh, /strictly sequentially.*NO `&`|never in parallel and never with `&`/is);
  assert.match(fh, /git-common-dir/);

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

    const repeated = await execFileAsync("bash", [installScript, "--all"], { cwd: ROOT, env });
    assert.equal(repeated.stdout.match(/Linked 0 skill/g)?.length, 2);
    const uninstallRes = await execFileAsync("bash", [installScript, "--all", "--uninstall"], { cwd: ROOT, env });
    assert.match(uninstallRes.stdout, /Removed 8 skill symlink\(s\) from .*\/\.codex\/skills/);
    assert.match(uninstallRes.stdout, /Removed 8 skill symlink\(s\) from .*\/\.freehand\/skills/);

    for (const target of [".codex", ".freehand"]) {
      for (const skill of EXPECTED_SKILLS) {
        const linkPath = join(tempHome, target, "skills", skill);
        assert.equal(await exists(linkPath), false, `Expected symlink removed at ${linkPath}`);
      }
    }
    const removedAgain = await execFileAsync("bash", [installScript, "--uninstall"], { env });
    assert.equal(removedAgain.stdout.match(/Removed 0 skill/g)?.length, 2);
  } finally {
    await rm(tempHome, { recursive: true, force: true });
  }
});

test("install and removal preserve files, directories, foreign and dangling links in both hosts", async t => {
  const HOME = await mkdtemp(join(tmpdir(), "installer-"));
  t.after(() => rm(HOME, { recursive: true, force: true }));
  for (const host of [".codex", ".freehand"]) {
    const dir = join(HOME, host, "skills");
    const foreign = join(HOME, host, "foreign");
    await mkdir(foreign, { recursive: true });
    await symlink(foreign, dir);
    await execFileAsync("bash", [join(ROOT, "scripts/install.sh"), "--" + host.slice(1)],
      { env: { ...process.env, HOME } });
    assert.deepEqual(await readdir(foreign), []);
    await rm(dir);
    await mkdir(join(dir, "swift-craft"), { recursive: true });
    await writeFile(join(dir, "swift-learn"), "local");
    await symlink("swift-craft", join(dir, "swift-review"));
    await symlink("missing", join(dir, "swift-tests"));
    await symlink(join(ROOT, "skills/swift-tests"), join(dir, "swift-design"));
    const own = join(dir, "swift-perf");
    await symlink(join(ROOT, "skills/swift-perf"), own);
    const inode = (await lstat(own)).ino;
    for (const action of [[], [], ["--uninstall"], ["--uninstall"]]) {
      const result = await execFileAsync("bash", [join(ROOT, "scripts/install.sh"), "--" + host.slice(1), ...action],
        { env: { ...process.env, HOME } });
      assert.equal(result.stderr.match(/Пропущено/g)?.length, 5);
      assert.deepEqual(await readdir(join(dir, "swift-craft")), []);
      assert.equal(await readFile(join(dir, "swift-learn"), "utf8"), "local");
      assert.equal(await readlink(join(dir, "swift-review")), "swift-craft");
      assert.equal(await readlink(join(dir, "swift-tests")), "missing");
      assert.equal(await readlink(join(dir, "swift-design")), join(ROOT, "skills/swift-tests"));
      if (!action.length) assert.equal((await lstat(own)).ino, inode);
      else await assert.rejects(lstat(own), { code: "ENOENT" });
    }
  }
});
