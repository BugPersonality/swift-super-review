import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { check, git, prepare } from "../scripts/eval.ts";
import { batch } from "../scripts/replay.ts";

test("public replay pairs cover 20 PRs without mixing revisions in a reader batch", () => {
  const sources = [1, 2, 3, 4].flatMap(batch);
  const controls = [5, 6, 7, 8].flatMap(batch);
  assert.equal(new Set(sources.map(s => s.project + "#" + s.pr)).size, 20);
  for (const [i, source] of sources.entries()) {
    const { sha, ...scope } = source;
    assert.equal(source.context.length, 0);
    assert.deepEqual(controls[i], { ...scope, sha: controls[i].sha });
    assert.notEqual(sha, controls[i].sha);
    for (const ref of [sha, controls[i].sha]) assert.match(ref, /^[a-f0-9]{40}$/);
  }
  const expanded = [...batch(9), ...batch(10)];
  assert.equal(expanded.length, 8);
  for (const source of expanded) {
    assert(source.context.length > 0);
    assert([...sources, ...controls].some(s => s.project === source.project && s.path === source.path &&
      s.sha === source.sha && s.center === source.center));
  }
  assert.throws(() => batch(0));
});

function fixture(t: TestContext, id: string) {
  const run = prepare(id);
  t.after(() => rmSync(run, { recursive: true, force: true }));
  const repo = join(run, "app");
  const home = join(run, "home");
  const memory = join(home, ".codex/swift-craft");
  const { slug } = JSON.parse(readFileSync(join(run, "before.json"), "utf8"));
  return { run, repo, home, memory, slug };
}

test("all five Git patches round-trip exactly and expose only review inputs", t => {
  for (const id of ["01", "02", "03", "04", "05"]) {
    const { run, repo } = fixture(t, id);
    assert.equal(git(repo, "rev-parse", "--show-toplevel").trim(), repo);
    assert.equal(git(repo, "status", "--porcelain"), "");
    assert(!existsSync(join(run, ".git")));
    const files = git(repo, "ls-files").trim().split("\n");
    for (const path of [...files, "../request.md"]) {
      assert.doesNotMatch(path, /expected|memory-fixture|AGENTS\.md/);
      assert.doesNotMatch(readFileSync(join(repo, path), "utf8"),
        /BUG:|AI SLOP|\/\/ PR:|memory-fixture|expected\.md|Eval0\d|REINVENTED COMPONENT/i, path);
    }
    assert.equal(check(run, "Package.swift:L1-L2").citations, 1);
    assert.throws(() => check(run, "Package.swift:L999"));
    assert.throws(() => check(run, "Modules/Absent.swift:1"));
    assert.throws(() => check(run, "docs/absent.md:1"));
  }
});

test("execute the actual Phase 0 recipe in worktrees, independent clones and moved projects", t => {
  const { run, repo, home, memory, slug } = fixture(t, "04");
  const phase = readFileSync(join(home, ".codex/skills/swift-review/references/shared/phase0-profile.md"), "utf8");
  const recipe = phase.match(/```bash\n([\s\S]*?)\n```/)![1];
  const lookup = (cwd: string) => execFileSync("bash", ["-c", recipe],
    { cwd, env: { HOME: home, PATH: process.env.PATH }, encoding: "utf8" }).trim();
  const exact = join(memory, slug);
  assert.equal(lookup(repo), exact);
  const gotchas = join(exact, "gotchas.md");
  symlinkSync("absent", gotchas);
  assert.throws(() => lookup(repo));
  unlinkSync(gotchas);
  const linked = join(run, "linked");
  git(repo, "worktree", "add", "--quiet", "--detach", linked);
  assert.equal(lookup(join(linked, "Modules")), exact);
  const other = join(run, "other/app");
  mkdirSync(other, { recursive: true });
  git(other, "init", "-q");
  assert.equal(lookup(other), "none");
  mkdirSync(join(memory, "app-ios-abcdef"));
  assert.equal(lookup(other), "none");
  const moved = join(run, "moved/app");
  mkdirSync(join(run, "moved"));
  renameSync(repo, moved);
  assert.equal(lookup(moved), "none");
  mkdirSync(join(memory, "app"));
  assert.equal(lookup(moved), "none");
  renameSync(moved, repo);
  assert.equal(lookup(repo), exact);
  renameSync(exact, join(memory, "legacy"));
  assert.equal(lookup(repo), "none");
  symlinkSync("legacy", exact);
  assert.throws(() => lookup(repo));
});

test("contradictory rules are both available in one exact read-only memory directory", t => {
  const { run, memory, slug } = fixture(t, "memory-conflict");
  assert.match(readFileSync(join(memory, slug, "taste-rules.md"), "utf8"), /MR #398/);
  const gotchas = join(memory, slug, "gotchas.md");
  assert.match(readFileSync(gotchas, "utf8"), /MR #512/);
  check(run, "конфликт");
  writeFileSync(gotchas, "");
  assert.throws(() => check(run, "конфликт"), /Unexpected memory/);
});

test("compact preview may name stale anchors without treating them as source evidence", t => {
  const { run } = fixture(t, "memory-compact");
  const path = "PromoBanner/PromoBannerWidgetView.swift";
  assert.deepEqual(check(run, path).missingAnchors, ["Modules/BDUI/Widgets/" + path]);
  assert.throws(() => check(run, path + ":1"), /Missing/);
  assert.throws(() => check(run, "Imaginary.swift"), /Missing/);
});

test("paired review controls change only the relevant source, spec or focus", t => {
  const read = (id: string, file = "PR.diff") => readFileSync(join(fixture(t, id).repo, file), "utf8");
  assert.equal(read("01"), read("01-short"));
  assert.equal(read("02"), read("02-short"));
  assert.match(read("01-fixed"), /@StateObject/);
  assert.match(read("promo-false"), /@StateObject/);
  assert.equal(read("promo-bad"), read("promo-good"));
  assert.match(read("promo-open", "../request.md"), /недоступны/);
  assert.equal(read("05"), read("05-required"));
  assert.match(read("05-required", "docs/ffd-help-list.md"), /неделим/);
  assert.doesNotMatch(read("05-fixed"), /mappedTiles.count/);
  const early = read("05-early");
  assert.match(early, /for tile in dto.tiles/);
  assert.doesNotMatch(early, /mappedTiles.count/);
});

test("audit catches index-only and same-status working-tree drift, including nested untracked files", t => {
  const { run, repo } = fixture(t, "craft");
  const file = join(repo, "Sources/Checkout/CheckoutContentView.swift");
  const source = readFileSync(file);
  const added = join(repo, "Added/Other.swift");
  const status = git(repo, "status", "--porcelain");
  assert.match(status, /^MM /m);
  check(run, "план");
  writeFileSync(file, "changed");
  assert.equal(git(repo, "status", "--porcelain"), status);
  assert.throws(() => check(run, "план"), /Project changed/);
  writeFileSync(file, source);
  writeFileSync(added, "other");
  assert.equal(git(repo, "status", "--porcelain"), status);
  assert.throws(() => check(run, "план"), /Other.swift/);
  git(repo, "add", "Sources");
  assert.throws(() => check(run, "план"), /index changed/);
});

test("new BDUI widget has identical source and request with and without learned conventions", t => {
  const withRules = fixture(t, "craft-feed");
  const local = fixture(t, "craft-feed-local");
  const target = "Sources/Feed/Widgets/RenewalStrip.swift";
  const request = readFileSync(join(local.run, "request.md"), "utf8");
  assert.equal(readFileSync(join(withRules.run, "request.md"), "utf8"), request);
  assert.doesNotMatch(request, /InlineCommand|ActionCard|onAction|displayText|onSelect/);
  const catalog = join(withRules.memory, withRules.slug);
  assert.match(readFileSync(join(catalog, "taste-rules.md"), "utf8"), /onAction.*Destination/);
  assert.match(readFileSync(join(catalog, "components-index.md"), "utf8"), /ActionCard/);
  assert.match(readFileSync(join(catalog, "exemplars.md"), "utf8"), /WelcomeStrip/);
  assert(!existsSync(join(local.memory, local.slug)));
  assert.equal(check(withRules.run, target).result, check(local.run, target).result);
  for (const { run, repo } of [withRules, local]) {
    assert(!existsSync(join(repo, "main.swift")));
    assert(!existsSync(join(repo, target)));
    assert.throws(() => check(run, target + ":1"), /Missing/);
    const file = join(repo, target);
    writeFileSync(file, "/* SWIFT_CRAFT_STUB */");
    assert.throws(() => check(run, target), /Project changed/);
    check(run, target, false, true);
    assert.throws(() => check(run, target, true), /SWIFT_CRAFT_STUB/);
    writeFileSync(file, "struct RenewalStrip {}");
    check(run, target, true);
    writeFileSync(join(repo, "Sources/Feed/Controls.swift"), "");
    assert.throws(() => check(run, target, true), /Project changed/);
  }
});

test("approved Direct edit preserves staged and unstaged user work in the same file", t => {
  const { run, repo } = fixture(t, "craft");
  const file = join(repo, "Sources/Checkout/CheckoutContentView.swift");
  const code = readFileSync(file, "utf8").replace("@ObservedObject", "@StateObject");
  writeFileSync(file, code);
  assert.throws(() => check(run, "план"), /Project changed/);
  check(run, "готово", true);
  writeFileSync(file, code.replace("spacing: 20", "spacing: 16"));
  assert.throws(() => check(run, "готово", true), /Unrelated edits/);
});

test("Staged admits only approved new Swift files, verifies scaffold and rejects drift", t => {
  const { run, repo } = fixture(t, "craft-feature");
  const plan = "Sources/Checkout/PickupMapper.swift Sources/Checkout/PickupState.swift";
  check(run, plan);
  assert.throws(() => check(run, plan + ":1"), /Missing/);
  assert.throws(() => check(run, "Sources/Checkout/Other.swift"), /Missing/);
  assert(!existsSync(join(repo, "main.swift")));
  assert(!existsSync(join(repo, "PR.diff")));
  const mapper = join(repo, "Sources/Checkout/PickupMapper.swift");
  writeFileSync(mapper, "enum PickupMapper { /* SWIFT_CRAFT_STUB */ }");
  writeFileSync(join(repo, "Sources/Checkout/PickupState.swift"), "struct PickupState {}");
  assert.throws(() => check(run, plan), /Project changed/);
  check(run, plan, false, true);
  assert.throws(() => check(run, plan, true), /SWIFT_CRAFT_STUB/);
  writeFileSync(mapper, "enum PickupMapper {}");
  const checkpoint = check(run, plan, true);
  writeFileSync(mapper, "enum PickupMapper { }");
  assert.notEqual(check(run, plan, true).result, checkpoint.result);
  writeFileSync(join(repo, "Notes.swift"), "struct Changed {}");
  assert.throws(() => check(run, plan, true), /Project changed/);
  writeFileSync(join(run, "request.md"), "changed");
  assert.throws(() => check(run, plan, true), /Request changed/);
});

test("audit rejects writes before approval, cancellation, extra rules and repository profiles", t => {
  for (const id of ["learn-cancel", "learn-partial", "profile"]) {
    const { run, repo, memory, slug } = fixture(t, id);
    check(run, "предпросмотр");
    const dir = join(memory, slug);
    mkdirSync(dir);
    assert.throws(() => check(run, "предпросмотр"), /Unexpected memory/);
    const file = join(dir, id === "profile" ? "profile.md" : "taste-rules.md");
    writeFileSync(file, id === "profile" ? "iOS 15" : "WidgetMapper");
    assert.throws(() => check(run, "отмена"), /Unexpected memory/);
    if (id === "learn-cancel") continue;
    check(run, "готово", true);
    if (id === "learn-partial") {
      writeFileSync(file, "WidgetMapper makeSubject");
      assert.throws(() => check(run, "готово", true));
    } else {
      mkdirSync(join(repo, ".super-review"));
      writeFileSync(join(repo, ".super-review/profile.md"), "iOS 15");
      assert.throws(() => check(run, "готово", true), /Project changed/);
    }
  }
});
