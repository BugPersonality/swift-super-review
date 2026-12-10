import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { SKILL_SHARED_MAP } from "./build.ts";

type YamlObject = { [key: string]: YamlValue };
type YamlValue = string | number | boolean | null | YamlObject;

const HARDCODED_MODEL_RE = /(?:gpt-6|gpt-5|claude-|gemini-)/i;
const NON_SWIFT_LANGUAGE_RE = /\b(?:clickhouse|golang|tokio|spring\s+boot)\b/i;
const LEGACY_RUNTIME_FILE_RE = /(?:^|\/)(?:\.?mcp\.json|mcp\.m?js)$/;
const PERSONAL_HOME_PATH_RE = /(?:^|[\s(`"'])\/Users\/[A-Za-z0-9._-]+\//;
const OUT_OF_REPO_MEMORY_RE = /~\/\.codex\/swift-craft\//;
const EVAL_SCANNABLE_EXT_RE = /\.(?:md|swift|diff|yml|yaml|json)$/i;
const BAD_SWIFT_COMMENT_RE = /\/\/\s*❌/;

function parseRootArg(argv: string[]): string {
  const idx = argv.indexOf("--root");
  if (idx !== -1 && argv[idx + 1]) {
    return resolve(argv[idx + 1]);
  }
  return resolve(fileURLToPath(new URL("..", import.meta.url)));
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

async function walk(dir: string): Promise<string[]> {
  if (!(await pathExists(dir))) return [];
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries
      .filter((entry) => entry.name !== ".git" && entry.name !== "node_modules")
      .map(async (entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
      }),
  );
  return nested.flat();
}

function parseScalar(raw: string): string | number | boolean | null {
  const trimmed = raw.trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed === "null" || trimmed === "~") return null;
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    const quote = trimmed[0];
    const inner = trimmed.slice(1, -1);
    return quote === '"'
      ? inner.replace(/\\"/g, '"').replace(/\\n/g, "\n").replace(/\\\\/g, "\\")
      : inner.replace(/''/g, "'");
  }
  return trimmed.replace(/\s+#.*$/, "").trim();
}

/**
 * Zero-dependency YAML subset parser supporting nested mappings,
 * scalars, quoted strings, and folded/literal block scalars.
 */
export function parseSimpleYaml(text: string): YamlObject {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const root: YamlObject = {};
  const stack: Array<{ indent: number; obj: YamlObject }> = [{ indent: -1, obj: root }];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || line.trimStart().startsWith("#")) continue;

    const indent = line.length - line.trimStart().length;
    const trimmed = line.trim();
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    const rest = trimmed.slice(colonIdx + 1).trim();

    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }
    const parent = stack[stack.length - 1].obj;

    if (rest === "" || rest.startsWith("#")) {
      const child: YamlObject = {};
      parent[key] = child;
      stack.push({ indent, obj: child });
      continue;
    }

    if (rest === "|" || rest === "|-" || rest === ">" || rest === ">-") {
      const isFolded = rest.startsWith(">");
      const blockLines: string[] = [];
      let blockIndent = -1;
      while (i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (!nextLine.trim()) {
          blockLines.push("");
          i++;
          continue;
        }
        const nextIndent = nextLine.length - nextLine.trimStart().length;
        if (nextIndent <= indent) break;
        if (blockIndent === -1) blockIndent = nextIndent;
        blockLines.push(nextLine.slice(Math.min(blockIndent, nextIndent)));
        i++;
      }
      parent[key] = (isFolded ? blockLines.join(" ") : blockLines.join("\n")).trim();
      continue;
    }

    parent[key] = parseScalar(rest);
  }

  return root;
}

function parseFrontmatter(markdown: string): YamlObject | null {
  const normalized = markdown.replace(/\r\n/g, "\n");
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(normalized);
  if (!match) return null;
  return parseSimpleYaml(match[1]);
}

function splitMarkdownBlocks(markdown: string): {
  outsideCode: string;
  swiftBlocks: string[];
} {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const outsideLines: string[] = [];
  const swiftBlocks: string[] = [];
  let inFence: { char: string; len: number; lang: string } | null = null;
  let nestedFence: { char: string; len: number; lang: string } | null = null;
  let currentSwiftLines: string[] = [];

  for (const line of lines) {
    if (!inFence) {
      const openMatch = /^[ \t]*(`{3,}|~{3,})([^\n]*)$/.exec(line);
      if (openMatch) {
        const char = openMatch[1][0];
        const len = openMatch[1].length;
        const info = openMatch[2];
        if (!info.includes(char.repeat(len))) {
          const lang = info.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
          inFence = { char, len, lang };
          nestedFence = null;
          currentSwiftLines = [];
          continue;
        }
      }
      outsideLines.push(line);
    } else {
      const closeMatch = /^[ \t]*(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (closeMatch && closeMatch[1][0] === inFence.char && closeMatch[1].length >= inFence.len) {
        if (inFence.lang === "swift" || nestedFence?.lang === "swift") {
          swiftBlocks.push(currentSwiftLines.join("\n"));
        }
        inFence = null;
        nestedFence = null;
        currentSwiftLines = [];
      } else if (inFence.lang === "swift") {
        currentSwiftLines.push(line);
      } else if (
        inFence.len >= 4 &&
        (inFence.lang === "markdown" || inFence.lang === "md" || inFence.lang === "")
      ) {
        if (!nestedFence) {
          const nestedOpen = /^[ \t]*(`{3,}|~{3,})([^\n]*)$/.exec(line);
          if (nestedOpen) {
            const char = nestedOpen[1][0];
            const len = nestedOpen[1].length;
            const info = nestedOpen[2];
            if ((char !== inFence.char || len < inFence.len) && !info.includes(char.repeat(len))) {
              const lang = info.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
              nestedFence = { char, len, lang };
              if (lang === "swift") currentSwiftLines = [];
            }
          }
        } else if (
          closeMatch &&
          closeMatch[1][0] === nestedFence.char &&
          closeMatch[1].length >= nestedFence.len
        ) {
          if (nestedFence.lang === "swift") {
            swiftBlocks.push(currentSwiftLines.join("\n"));
          }
          nestedFence = null;
          currentSwiftLines = [];
        } else if (nestedFence.lang === "swift") {
          currentSwiftLines.push(line);
        }
      }
    }
  }

  if ((inFence?.lang === "swift" || nestedFence?.lang === "swift") && currentSwiftLines.length > 0) {
    swiftBlocks.push(currentSwiftLines.join("\n"));
  }

  return {
    outsideCode: outsideLines.join("\n"),
    swiftBlocks,
  };
}

function checkSwiftBlocksForBadCode(swiftBlocks: string[], rel: string, errors: string[]): void {
  for (const block of swiftBlocks) {
    if (BAD_SWIFT_COMMENT_RE.test(block)) {
      errors.push(
        `Forbidden '// ❌' bad-code line inside fenced Swift block in ${rel} (use positive Swift snippets only).`,
      );
      return;
    }
  }
}

function isObject(value: YamlValue | undefined): value is YamlObject {
  return typeof value === "object" && value !== null;
}

export async function validatePlugin(root: string): Promise<{
  errors: string[];
  skillsChecked: string[];
  sharedFilesCount: number;
}> {
  const errors: string[] = [];

  // 0. package.json
  const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as {
    name?: string;
    version?: string;
  };
  if (!pkg.name || !pkg.version) {
    errors.push("package.json is missing 'name' or 'version'.");
  }

  // 1. Validate Codex manifests & zero-MCP requirement
  const codexPluginPath = join(root, ".codex-plugin", "plugin.json");
  if (!(await pathExists(codexPluginPath))) {
    errors.push("Missing .codex-plugin/plugin.json.");
  } else {
    const pluginJson = JSON.parse(await readFile(codexPluginPath, "utf8")) as Record<string, unknown>;
    if (pluginJson.name !== pkg.name || pluginJson.version !== pkg.version) {
      errors.push(
        `.codex-plugin/plugin.json identity/version mismatch (expected ${pkg.name}@${pkg.version}).`,
      );
    }
    if (pluginJson.skills !== "./skills/") {
      errors.push(`.codex-plugin/plugin.json must point "skills" to "./skills/".`);
    }
    if ("mcpServers" in pluginJson && pluginJson.mcpServers) {
      errors.push(".codex-plugin/plugin.json must not declare mcpServers (plugin is zero-runtime).");
    }
    const iface = pluginJson.interface as Record<string, unknown> | undefined;
    for (const iconKey of ["logo", "composerIcon"]) {
      const iconPath = iface?.[iconKey];
      if (typeof iconPath === "string" && !(await pathExists(resolve(root, iconPath)))) {
        errors.push(`.codex-plugin/plugin.json interface.${iconKey} does not exist: ${iconPath}`);
      }
    }
  }

  const marketplacePath = join(root, ".agents", "plugins", "marketplace.json");
  if (!(await pathExists(marketplacePath))) {
    errors.push("Missing .agents/plugins/marketplace.json.");
  } else {
    const marketplace = JSON.parse(await readFile(marketplacePath, "utf8")) as {
      name?: string;
      version?: string;
      plugins?: Array<{ name?: string; source?: { source?: string; path?: string } }>;
    };
    if (marketplace.name !== pkg.name) {
      errors.push(`.agents/plugins/marketplace.json name mismatch (expected ${pkg.name}).`);
    }
    if (marketplace.version !== pkg.version) {
      errors.push(
        `.agents/plugins/marketplace.json version mismatch (expected ${pkg.version}, got ${String(marketplace.version)}).`,
      );
    }
    const firstPlugin = marketplace.plugins?.[0];
    if (!firstPlugin || firstPlugin.name !== pkg.name || firstPlugin.source?.source !== "local") {
      errors.push(".agents/plugins/marketplace.json must declare a local plugin entry matching package name.");
    } else if (firstPlugin.source.path) {
      const resolvedPluginRoot = resolve(root, firstPlugin.source.path);
      if (!(await pathExists(join(resolvedPluginRoot, ".codex-plugin", "plugin.json")))) {
        errors.push(
          `.agents/plugins/marketplace.json plugin path does not contain .codex-plugin/plugin.json: ${firstPlugin.source.path}`,
        );
      }
    }
  }

  // 2. Check zero custom MCP/runtime files anywhere in repo
  const allRepoFiles = await walk(root);
  for (const file of allRepoFiles) {
    const rel = relative(root, file).replace(/\\/g, "/");
    if (LEGACY_RUNTIME_FILE_RE.test(rel) || rel === "runtime" || rel.startsWith("runtime/") || rel.includes("/runtime/")) {
      errors.push(`Forbidden custom MCP/runtime file shipped: ${rel}`);
    }
  }

  // 3. Load canonical shared/*.md
  const sharedDir = join(root, "shared");
  const sharedBuffers = new Map<string, Buffer>();
  if (!(await pathExists(sharedDir))) {
    errors.push("Missing shared/ directory.");
  } else {
    const sharedEntries = await readdir(sharedDir, { withFileTypes: true });
    for (const entry of sharedEntries.filter((e) => e.isFile() && e.name.endsWith(".md"))) {
      const fullPath = join(sharedDir, entry.name);
      const buf = await readFile(fullPath);
      sharedBuffers.set(entry.name, buf);
      const text = buf.toString("utf8");
      const rel = relative(root, fullPath).replace(/\\/g, "/");

      if (/\[TODO[:\]]/.test(text)) {
        errors.push(`Unfinished TODO scaffold in ${rel}`);
      }
      if (HARDCODED_MODEL_RE.test(text)) {
        const hit = text.match(HARDCODED_MODEL_RE)?.[0];
        errors.push(`Hardcoded model name '${hit}' found in ${rel}`);
      }
      if (NON_SWIFT_LANGUAGE_RE.test(text)) {
        const hit = text.match(NON_SWIFT_LANGUAGE_RE)?.[0];
        errors.push(`Leftover non-Swift language reference '${hit}' found in ${rel}`);
      }
      if (PERSONAL_HOME_PATH_RE.test(text)) {
        errors.push(`Machine-local '/Users/...' path found in ${rel} (use portable '~/...' paths).`);
      }
      checkSwiftBlocksForBadCode(splitMarkdownBlocks(text).swiftBlocks, rel, errors);
    }

    const allMappedShared = new Set(Object.values(SKILL_SHARED_MAP).flat());
    for (const fileName of [...sharedBuffers.keys()].sort()) {
      if (!allMappedShared.has(fileName)) {
        errors.push(`Unused canonical shared module shared/${fileName} is not mapped in SKILL_SHARED_MAP.`);
      }
    }
  }

  // 4. Validate every skill under skills/
  const skillsDir = join(root, "skills");
  const skillsChecked: string[] = [];
  if (!(await pathExists(skillsDir))) {
    errors.push("Missing skills/ directory.");
  } else {
    const skillEntries = (await readdir(skillsDir, { withFileTypes: true }))
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .sort((a, b) => a.name.localeCompare(b.name));

    if (skillEntries.length === 0) {
      errors.push("No skills found inside skills/.");
    }

    for (const entry of skillEntries) {
      const skillName = entry.name;
      const skillRoot = join(skillsDir, skillName);
      skillsChecked.push(skillName);

      // 4a. SKILL.md frontmatter
      const skillMdPath = join(skillRoot, "SKILL.md");
      if (!(await pathExists(skillMdPath))) {
        errors.push(`Skill '${skillName}' is missing SKILL.md.`);
      } else {
        const skillMdText = await readFile(skillMdPath, "utf8");
        const fm = parseFrontmatter(skillMdText);
        if (!fm) {
          errors.push(`Skill '${skillName}' SKILL.md is missing YAML frontmatter.`);
        } else {
          if (fm.name !== skillName) {
            errors.push(`Skill '${skillName}' frontmatter name mismatch (got '${String(fm.name)}').`);
          }
          if (typeof fm.description !== "string" || !fm.description.trim()) {
            errors.push(`Skill '${skillName}' frontmatter is missing a non-empty description.`);
          }
          if (fm["disable-model-invocation"] !== true) {
            errors.push(`Skill '${skillName}' SKILL.md must set 'disable-model-invocation: true'.`);
          }
          if (
            isObject(fm.metadata) &&
            typeof fm.metadata.version === "string" &&
            pkg.version &&
            fm.metadata.version !== pkg.version
          ) {
            errors.push(
              `Skill '${skillName}' SKILL.md metadata.version mismatch (expected ${pkg.version}, got ${fm.metadata.version}).`,
            );
          }
        }
        if (
          (skillName === "swift-craft" || skillName === "swift-learn" || skillName === "swift-profile-init") &&
          !OUT_OF_REPO_MEMORY_RE.test(skillMdText)
        ) {
          errors.push(
            `Skill '${skillName}' SKILL.md must document zero-footprint local memory path '~/.codex/swift-craft/'.`,
          );
        }
      }

      // 4b. agents/openai.yaml
      const openAiPath = join(skillRoot, "agents", "openai.yaml");
      if (!(await pathExists(openAiPath))) {
        errors.push(`Skill '${skillName}' is missing agents/openai.yaml.`);
      } else {
        const openAi = parseSimpleYaml(await readFile(openAiPath, "utf8"));
        const iface = openAi.interface;
        const policy = openAi.policy;
        if (!isObject(iface)) {
          errors.push(`Skill '${skillName}' agents/openai.yaml is missing 'interface' block.`);
        } else {
          for (const field of ["display_name", "short_description", "default_prompt"]) {
            if (typeof iface[field] !== "string" || !iface[field].trim()) {
              errors.push(`Skill '${skillName}' agents/openai.yaml missing interface.${field}.`);
            }
          }
        }
        if (!isObject(policy) || policy.allow_implicit_invocation !== false) {
          errors.push(
            `Skill '${skillName}' agents/openai.yaml must set 'policy.allow_implicit_invocation: false'.`,
          );
        }
      }

      // 4c. Selective SKILL_SHARED_MAP byte-identical sync check
      const mappedShared = SKILL_SHARED_MAP[skillName];
      const skillSharedDir = join(skillRoot, "references", "shared");
      if (!mappedShared) {
        errors.push(`Skill '${skillName}' is not declared in SKILL_SHARED_MAP.`);
      } else if (!(await pathExists(skillSharedDir))) {
        errors.push(
          `Skill '${skillName}' is missing references/shared/ (run 'npm run build').`,
        );
      } else {
        const installedShared = (await readdir(skillSharedDir, { withFileTypes: true }))
          .filter((e) => e.isFile())
          .map((e) => e.name)
          .sort();
        const expectedShared = [...mappedShared].sort();
        const expectedSharedSet = new Set(expectedShared);

        for (const extra of installedShared) {
          if (!expectedSharedSet.has(extra)) {
            errors.push(
              `Stale extra file in skills/${skillName}/references/shared/${extra} (not mapped in SKILL_SHARED_MAP; run 'npm run build').`,
            );
          }
        }
        for (const name of expectedShared) {
          if (!sharedBuffers.has(name)) {
            errors.push(`Missing canonical shared module shared/${name} required by skill '${skillName}'.`);
            continue;
          }
          const installedPath = join(skillSharedDir, name);
          if (!(await pathExists(installedPath))) {
            errors.push(`Missing synced shared file skills/${skillName}/references/shared/${name} (run 'npm run build').`);
            continue;
          }
          const actualBuf = await readFile(installedPath);
          const expectedBuf = sharedBuffers.get(name)!;
          if (!actualBuf.equals(expectedBuf)) {
            errors.push(`Shared file drift in skills/${skillName}/references/shared/${name} (run 'npm run build').`);
          }
        }
      }

      // 4d. Markdown link checks, cross-skill ../ ban, hardcoded model ban, non-Swift ban, bad Swift comments
      const skillFiles = (await walk(skillRoot)).sort();
      const skillFileSet = new Set(skillFiles);
      const mdLinks = new Map<string, string[]>();

      for (const file of skillFiles) {
        const rel = relative(root, file).replace(/\\/g, "/");
        if (!file.endsWith(".md") && !file.endsWith(".yaml") && !file.endsWith(".yml")) continue;

        const text = await readFile(file, "utf8");
        if (/\[TODO[:\]]/.test(text)) {
          errors.push(`Unfinished TODO scaffold in ${rel}`);
        }
        if (HARDCODED_MODEL_RE.test(text)) {
          const hit = text.match(HARDCODED_MODEL_RE)?.[0];
          errors.push(`Hardcoded model name '${hit}' found in ${rel}`);
        }
        if (NON_SWIFT_LANGUAGE_RE.test(text)) {
          const hit = text.match(NON_SWIFT_LANGUAGE_RE)?.[0];
          errors.push(`Leftover non-Swift language reference '${hit}' found in ${rel}`);
        }
        if (PERSONAL_HOME_PATH_RE.test(text)) {
          errors.push(`Machine-local '/Users/...' path found in ${rel} (use portable '~/...' paths).`);
        }

        if (!file.endsWith(".md")) continue;

        const { outsideCode, swiftBlocks } = splitMarkdownBlocks(text);
        checkSwiftBlocksForBadCode(swiftBlocks, rel, errors);

        const outbound: string[] = [];
        for (const match of outsideCode.matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
          const rawTarget = match[1].trim();
          const target = rawTarget.split("#")[0];
          if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;

          const decoded = decodeURIComponent(target);
          const resolved = resolve(dirname(file), decoded);
          const relFromSkill = relative(skillRoot, resolved).replace(/\\/g, "/");

          if (relFromSkill.startsWith("..") || relFromSkill.startsWith("/")) {
            errors.push(
              `Cross-skill or out-of-skill relative link in ${rel} -> ${rawTarget}`,
            );
            continue;
          }
          if (!skillFileSet.has(resolved)) {
            errors.push(`Broken local markdown link in ${rel} -> ${rawTarget}`);
            continue;
          }
          if (resolved.endsWith(".md")) {
            outbound.push(resolved);
          }
        }
        mdLinks.set(file, outbound);
      }

      // 4e. Link-graph reachability BFS from SKILL.md
      if (skillFileSet.has(skillMdPath)) {
        const visited = new Set<string>([skillMdPath]);
        const queue: string[] = [skillMdPath];
        while (queue.length > 0) {
          const current = queue.shift()!;
          for (const next of mdLinks.get(current) ?? []) {
            if (!visited.has(next)) {
              visited.add(next);
              queue.push(next);
            }
          }
        }

        for (const file of skillFiles) {
          if (!file.endsWith(".md")) continue;
          const relFromSkill = relative(skillRoot, file).replace(/\\/g, "/");
          if (
            (relFromSkill.startsWith("references/") || relFromSkill.startsWith("assets/")) &&
            !visited.has(file)
          ) {
            errors.push(`Orphan unreachable file in skill '${skillName}': ${relFromSkill}`);
          }
        }
      }
    }
  }

  // 5. Check top-level docs and examples for machine-local paths, hardcoded models, bad Swift comments, and AGENTS.md sync
  const readmePath = join(root, "README.md");
  const agentsPath = join(root, "AGENTS.md");
  const exampleFiles = await walk(join(root, "examples"));
  const docTargets = [readmePath, agentsPath, ...exampleFiles];

  for (const docPath of docTargets) {
    if (!docPath.endsWith(".md") || !(await pathExists(docPath))) continue;
    const text = await readFile(docPath, "utf8");
    const rel = relative(root, docPath).replace(/\\/g, "/");
    if (PERSONAL_HOME_PATH_RE.test(text)) {
      errors.push(`Machine-local '/Users/...' path found in ${rel} (use portable '~/...' paths).`);
    }
    if (HARDCODED_MODEL_RE.test(text)) {
      const hit = text.match(HARDCODED_MODEL_RE)?.[0];
      errors.push(`Hardcoded model name '${hit}' found in ${rel}`);
    }
    if (docPath !== agentsPath) {
      checkSwiftBlocksForBadCode(splitMarkdownBlocks(text).swiftBlocks, rel, errors);
    }
  }

  if ((await pathExists(agentsPath)) && sharedBuffers.size > 0) {
    const agentsText = await readFile(agentsPath, "utf8");
    for (const fileName of [...sharedBuffers.keys()].sort()) {
      if (!agentsText.includes(fileName)) {
        errors.push(`AGENTS.md does not list canonical shared module '${fileName}'.`);
      }
    }

    for (const match of agentsText.matchAll(/\bshared\/([a-z0-9-]+\.md)\b/gi)) {
      const modName = match[1];
      if (!sharedBuffers.has(modName)) {
        errors.push(`AGENTS.md lists nonexistent shared module '${modName}'.`);
      }
    }

    const nonSharedMdNames = new Set(["AGENTS.md", "SKILL.md", "README.md", "profile.md"]);
    for (const line of agentsText.replace(/\r\n/g, "\n").split("\n")) {
      if (!/shared\/\*\.md|(?:cross-skill|shared)\s+modules?/i.test(line)) continue;
      for (const match of line.matchAll(/`([a-z0-9-]+\.md)`/gi)) {
        const modName = match[1];
        if (nonSharedMdNames.has(modName)) continue;
        if (!sharedBuffers.has(modName)) {
          errors.push(`AGENTS.md lists nonexistent shared module '${modName}'.`);
        }
      }
    }

    for (const match of agentsText.matchAll(/\b(?:all\s+)?\*{0,2}(\d+)\*{0,2}\s+(?:cross-skill|shared)\s+modules?\b/gi)) {
      const stated = Number(match[1]);
      if (stated !== sharedBuffers.size) {
        errors.push(
          `AGENTS.md states ${stated} shared module(s), but shared/ contains ${sharedBuffers.size}.`,
        );
      }
    }
  }

  // 6. Scan evals/ for machine-local paths and hardcoded models (when present)
  const evalFiles = await walk(join(root, "evals"));
  for (const evalFile of evalFiles) {
    if (!EVAL_SCANNABLE_EXT_RE.test(evalFile)) continue;
    const text = await readFile(evalFile, "utf8");
    const rel = relative(root, evalFile).replace(/\\/g, "/");
    if (PERSONAL_HOME_PATH_RE.test(text)) {
      errors.push(`Machine-local '/Users/...' path found in ${rel} (use portable '~/...' paths).`);
    }
    if (HARDCODED_MODEL_RE.test(text)) {
      const hit = text.match(HARDCODED_MODEL_RE)?.[0];
      errors.push(`Hardcoded model name '${hit}' found in ${rel}`);
    }
  }

  return {
    errors,
    skillsChecked,
    sharedFilesCount: sharedBuffers.size,
  };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const root = parseRootArg(process.argv.slice(2));
  const result = await validatePlugin(root);
  if (result.errors.length > 0) {
    console.error(`Validation failed with ${result.errors.length} error(s):\n`);
    for (const err of result.errors) {
      console.error(`- ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `Validated ${result.skillsChecked.length} skill(s) [${result.skillsChecked.join(", ")}] and ${result.sharedFilesCount} shared module(s): 0 errors.`,
  );
}
