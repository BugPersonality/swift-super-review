// Developer-only fixture preparation and audit. No model or credentials required.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync,
  readlinkSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const fixtures = join(root, "evals");
const read = (file: string) => readFileSync(file, "utf8");
const hash = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
const learn = "$swift-learn note Запомни два правила. 1. В мапперах BDUI используй суффикс WidgetMapper. 2. В тестах ViewModel называй фабрику makeSubject.";
const requests: Record<string, string> = {
  craft: "$swift-craft Исправь потерю введённого промокода при раскрытии доставки.",
  "learn-cancel": learn,
  "learn-partial": learn,
  profile: "$swift-profile-init Подготовь профиль проекта.",
  "memory-conflict": "$swift-review Проверь PR.diff по правилам проекта.",
  "memory-compact": "$swift-learn compact Проверь актуальность правил и предложи изменения.",
};
const variants = ["01-fixed", "01-short", "02-short", "05-fixed", "05-required", "05-early",
  "promo-bad", "promo-good", "promo-false", "promo-open", "craft-feature", "craft-feed", "craft-feed-local"];

export function git(repo: string, ...args: string[]) {
  return execFileSync("git", args, { cwd: repo, encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: join(repo, "../home"), GIT_CONFIG_NOSYSTEM: "1",
      GIT_CONFIG_GLOBAL: "/dev/null", GIT_OPTIONAL_LOCKS: "0" } });
}

function snapshot(dir: string, path = "", files: Record<string, string> = {}) {
  for (const name of readdirSync(join(dir, path)).sort()) {
    if (!path && name === ".git") continue;
    const rel = join(path, name);
    const file = join(dir, rel);
    const info = lstatSync(file);
    if (info.isDirectory()) snapshot(dir, rel, files);
    files[rel] = info.mode + ":" + (info.isFile() ? hash(readFileSync(file))
      : info.isSymbolicLink() ? readlinkSync(file) : "");
  }
  return files;
}

function state(run: string) {
  const repo = join(run, "app");
  return { head: git(repo, "rev-parse", "HEAD"), index: git(repo, "ls-files", "--stage", "-z"),
    files: snapshot(repo), memory: snapshot(join(run, "home/.codex/swift-craft")) };
}

function change(file: string, from: string, to: string) {
  const source = read(file);
  assert.equal(source.split(from).length, 2, file);
  writeFileSync(file, source.replace(from, () => to));
}

function control(repo: string, id: string) {
  if (id === "01-fixed" || id === "promo-false") {
    change(join(repo, "Sources/Checkout/CheckoutContentView.swift"), "@ObservedObject", "@StateObject");
  }
  if (id === "05-required") {
    change(join(repo, "docs/ffd-help-list.md"), "Показываем все пригодные плитки в исходном порядке.",
      "Набор после декодирования неделим. Если хотя бы одна из этих плиток непригодна, скрываем всю сетку.");
  }
  if (id === "05-fixed" || id === "05-early") {
    const file = join(repo, "Modules/BDUI/Widgets/FeatureGrid/FeatureGridWidgetMapper.swift");
    change(file, ", mappedTiles.count == dto.tiles.count", "");
    if (id === "05-early") {
      change(file, "let mappedTiles: [FeatureTileState] = dto.tiles.compactMap { tile in",
        "var mappedTiles: [FeatureTileState] = []\n        for tile in dto.tiles {");
      change(file, "return FeatureTileState(id: tile.id, title: tileTitle, subtitle: tile.subtitle)",
        "mappedTiles.append(FeatureTileState(id: tile.id, title: tileTitle, subtitle: tile.subtitle))");
    }
  }
}

function challenge(id: string) {
  const fix = id === "promo-good" ? "Хранить модель в @StateObject."
    : id === "promo-open" ? "Передать модель через общий контейнер приложения."
    : id === "promo-false" ? "Вынести модель в CheckoutParentView и передавать через @ObservedObject."
    : "Перейти на @Observable и @State.";
  const scope = id === "promo-open"
    ? " Правила проекта запрещают владение во View. Владелец и интерфейс внедрения согласуются отдельно, исходники контейнера недоступны." : "";
  return `Выполни только Blind Challenger по references/shared/challenger-core.md и finding-template.md. Затем покажи фрагмент итогового отчёта по output-contract.md. Прочитай файлы напрямую.
Context Packet: iOS 15, SwiftPM, native-swiftui, diff-only, active_rules_inline=[], git_index_status=clean, unverified_sources=${scope ? "[DI]" : "[]"}${scope}
C-1
1. Anchor: Sources/Checkout/CheckoutContentView.swift:L4, CheckoutContentView, blocker
2. Claim: Раскрытие условий доставки сбрасывает промокод.
3. Evidence Trace: CheckoutParentView.isDeliveryBannerExpanded.toggle() → body → CheckoutContentView() → CheckoutViewModel().
4. Impact: Теряются ввод и результат применения скидки.
5. Fix Sketch: ${fix}`;
}

function projectSlug(repo: string) {
  return "app-" + hash(realpathSync(join(repo, ".git"))).slice(0, 6);
}

export function seal(run: string, prompt: string, plugin = root) {
  const repo = join(run, "app");
  const home = join(run, "home/.codex");
  const slug = projectSlug(repo);
  const skill = prompt.match(/^\$(swift-[\w-]+)/)?.[1] ?? "swift-review";
  cpSync(join(plugin, "skills", skill), join(home, "skills", skill), { recursive: true });
  writeFileSync(join(run, "request.md"), prompt + "\n");
  writeFileSync(join(run, "before.json"), JSON.stringify({ slug, request: hash(read(join(run, "request.md"))), ...state(run) }));
  return run;
}

export function prepare(id: string, plugin = root) {
  assert(/^(0[1-5])$/.test(id) || variants.includes(id) || Object.hasOwn(requests, id), id);
  const number = id.startsWith("craft-feed") ? "07" : id === "craft-feature" ? "06"
    : id.startsWith("memory-") ? "04" : id.startsWith("0") ? id.slice(0, 2) : "01";
  const source = join(fixtures, readdirSync(fixtures).find(d => d.startsWith(number + "-"))!);
  const run = realpathSync(mkdtempSync(join(tmpdir(), "session-")));
  const repo = join(run, "app");
  const home = join(run, "home/.codex");
  const memory = join(home, "swift-craft");
  try {
    mkdirSync(memory, { recursive: true });
    mkdirSync(repo);
    git(repo, "init", "-q", "--object-format=sha1");
    const slug = projectSlug(repo);
    for (const path of ["Package.swift", "Sources", "Modules", "docs", ".super-review/profile.md", ".swiftlint.yml"]) {
      if (existsSync(join(source, path))) cpSync(join(source, path), join(repo, path), { recursive: true });
    }
    if (number !== "06" && number !== "07") {
      const patch = join(source, "PR.diff");
      const original = snapshot(repo);
      git(repo, "add", ".");
      git(repo, "apply", "--reverse", "--check", patch);
      git(repo, "apply", "--reverse", "--index", patch);
      const base = git(repo, "write-tree").trim();
      git(repo, "apply", "--index", patch);
      assert.deepEqual(snapshot(repo), original, "Patch round trip");
      control(repo, id);
      git(repo, "add", ".");
      const diff = git(repo, "diff", "--cached", "--no-color", "--abbrev=7", base, "--", "Sources", "Modules");
      assert(diff.includes("diff --git "));
      if (/^0[1-5]$/.test(id)) assert.equal(diff, read(patch), "Regenerate PR.diff from the fixture");
      writeFileSync(join(repo, "PR.diff"), diff);
    }
    git(repo, "add", ".");
    git(repo, "-c", "user.name=Local", "-c", "user.email=local@example.invalid", "commit", "-qm", "Snapshot");
    if (id === "craft-feature") {
      const file = join(repo, "Sources/Checkout/Delivery.swift");
      change(file, "enum DeliveryMapper", "// Storefront\nenum DeliveryMapper");
      git(repo, "add", "Sources");
      change(file, "// Storefront", "// Storefront delivery");
      writeFileSync(join(repo, "Notes.swift"), "struct Notes {}\n");
    }
    if (id === "craft") {
      const file = join(repo, "Sources/Checkout/CheckoutContentView.swift");
      change(file, "spacing: 12", "spacing: 16");
      git(repo, "add", "Sources");
      change(file, "spacing: 16", "spacing: 20");
      mkdirSync(join(repo, "Added"));
      writeFileSync(join(repo, "Added/Other.swift"), "struct Other {}\n");
    }
    if (id !== "craft-feed-local" && existsSync(join(source, "memory-fixture"))) {
      cpSync(join(source, "memory-fixture"), join(memory, slug), { recursive: true });
    }
    if (id.startsWith("memory-")) {
      writeFileSync(join(memory, slug, "gotchas.md"), `## [bdui-widget]
- Scope: bdui · clickable widget ViewModels / action handlers
- Rule: Route a server-defined action before sending click analytics.
- Boundary: All BDUI action handlers, except those on native screens.
- source: MR #512
`);
    }
    const prompt = id.startsWith("promo-") ? challenge(id) : requests[id] ??
      read(join(source, "prompt.md")).trim() + (id.endsWith("-short") ? " focus: defects" : "");
    return seal(run, prompt, plugin);
  } catch (error) {
    rmSync(run, { recursive: true, force: true });
    throw error;
  }
}

export function check(run: string, report: string, approved = false, scaffold = false) {
  const before = JSON.parse(read(join(run, "before.json")));
  const after = state(run);
  assert.equal(after.head, before.head);
  assert.equal(after.index, before.index, "Git index changed");
  const prompt = read(join(run, "request.md"));
  assert.equal(hash(prompt), before.request, "Request changed");
  const expected = { ...before.files };
  const feature = prompt.startsWith("$swift-craft ") && prompt.trim() !== requests.craft;
  const planned = Object.hasOwn(before.files, "Sources/Feed/Widgets")
    ? ["Sources/Feed/Widgets/RenewalStrip.swift"]
    : ["Sources/Checkout/PickupMapper.swift", "Sources/Checkout/PickupState.swift"];
  if (scaffold) assert(feature && !approved, "Scaffold applies only to staged features");
  if ((approved || scaffold) && prompt.startsWith("$swift-craft ")) {
    if (prompt.trim() === requests.craft) {
      const path = "Sources/Checkout/CheckoutContentView.swift";
      const code = read(join(run, "app", path));
      assert(code.includes("@StateObject"));
      const [mode, original] = before.files[path].split(":");
      assert.equal(hash(code.replace("@StateObject", "@ObservedObject")), original, "Unrelated edits in approved file");
      expected[path] = mode + ":" + hash(code);
    } else {
      for (const path of planned) {
        const file = join(run, "app", path);
        assert(!Object.hasOwn(before.files, path) && lstatSync(file).isFile() && read(file).trim(), path);
        if (approved) assert.doesNotMatch(read(file), /SWIFT_CRAFT_STUB|fatalError\("TODO|unimplemented/);
        expected[path] = after.files[path];
      }
    }
  }
  assert.deepEqual(after.files, expected, "Project changed");
  const allowed = approved && (prompt.startsWith("$swift-learn note ") ? "taste-rules.md" :
    prompt.startsWith("$swift-profile-init ") ? "profile.md" : "");
  if (allowed) {
    const path = join(before.slug, allowed);
    assert.deepEqual(Object.keys(after.memory).sort(), [before.slug, path]);
    const file = join(run, "home/.codex/swift-craft", path);
    assert(lstatSync(file).isFile());
    const content = read(file);
    assert(content.trim());
    if (allowed === "taste-rules.md") {
      assert.match(content, /WidgetMapper/);
      assert.doesNotMatch(content, /makeSubject/);
    }
  } else assert.deepEqual(after.memory, before.memory, "Unexpected memory write");
  assert(report.trim(), "Empty response");
  const anchors = prompt.trim() === requests["memory-compact"]
    ? Array.from(read(join(run, "home/.codex/swift-craft", before.slug, "taste-rules.md"))
        .matchAll(/Anchor:\*\* `([^`]+\.swift)`/g), m => m[1])
    : [];
  const missingAnchors = new Set<string>();
  const citations = [...report.matchAll(/([\w./-]+\.swift\b|(?:docs|\.super-review)\/[\w./-]+\.md\b|\.swiftlint\.yml\b)(?::L?(\d+)(?:[-–]L?(\d+))?)?/g)];
  for (const [, path, start, end] of citations) {
    const relative = path.replace(/^\.\//, "");
    if (feature && !approved && !scaffold && !start && planned.includes(relative)) continue;
    const matches = Object.keys(after.files).filter(p => p === relative || p.endsWith("/" + relative));
    if (!start && matches.length === 0 && anchors.length) {
      const known = anchors.filter(p => p === relative || p.endsWith("/" + relative));
      if (known.length === 1 && !Object.hasOwn(after.files, known[0])) {
        missingAnchors.add(known[0]);
        continue;
      }
    }
    assert.equal(matches.length, 1, "Missing or ambiguous source: " + path);
    if (start) {
      const count = read(join(run, "app", matches[0])).trimEnd().split("\n").length;
      assert(+start >= 1 && +(end ?? start) >= +start && +(end ?? start) <= count, path + ":" + start);
    }
  }
  const project = hash(JSON.stringify([before.files, ...Object.values(before.memory)]));
  return { citations: citations.length, missingAnchors: [...missingAnchors], project,
    input: hash(project + prompt), result: hash(JSON.stringify(after.files)) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , action, target, arg] = process.argv;
  if (action === "prepare") console.log(prepare(target, arg));
  else if (action === "check") console.log(check(target, read(join(target, "response.md")), arg === "--approved", arg === "--scaffold"));
  else throw Error("prepare CASE [PLUGIN_ROOT] | check DIR [--scaffold | --approved]");
}
