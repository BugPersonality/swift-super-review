import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

type YamlObject = { [key: string]: YamlValue };
type YamlValue = string | number | boolean | null | YamlObject;

const HARDCODED_MODEL_RE = /(?:gpt-6|gpt-5|claude-|gemini-)/i;
const NON_SWIFT_LANGUAGE_RE = /\b(?:clickhouse|golang|tokio|spring\s+boot)\b/i;
const LEGACY_RUNTIME_FILE_RE = /(?:^|\/)(?:\.?mcp\.json|mcp\.m?js)$/;
const PERSONAL_HOME_PATH_RE = /(?:^|[\s(`"'])\/Users\/[A-Za-z0-9._-]+\//;
const OUT_OF_REPO_MEMORY_RE = /~\/\.codex\/swift-craft\//;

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

function stripFencedCodeBlocks(markdown: string): string {
  return markdown.replace(/^```[\s\S]*?^```/gm, "");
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

      // 4c. Byte-identical shared/ sync check
      const skillSharedDir = join(skillRoot, "references", "shared");
      if (!(await pathExists(skillSharedDir))) {
        errors.push(
          `Skill '${skillName}' is missing references/shared/ (run 'npm run build').`,
        );
      } else {
        const installedShared = (await readdir(skillSharedDir, { withFileTypes: true }))
          .filter((e) => e.isFile())
          .map((e) => e.name)
          .sort();
        const expectedShared = [...sharedBuffers.keys()].sort();

        for (const extra of installedShared) {
          if (!sharedBuffers.has(extra)) {
            errors.push(`Stale extra file in skills/${skillName}/references/shared/${extra} (run 'npm run build').`);
          }
        }
        for (const name of expectedShared) {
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

      // 4d. Markdown link checks, cross-skill ../ ban, hardcoded model ban, non-Swift ban
      const skillFiles = await walk(skillRoot);
      const skillFileSet = new Set(skillFiles);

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

        const bodyWithoutCode = stripFencedCodeBlocks(text);
        for (const match of bodyWithoutCode.matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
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
          }
        }
      }
    }
  }

  // 5. Check top-level docs and examples for machine-local paths or hardcoded models (when present)
  const docTargets = [join(root, "README.md"), join(root, "AGENTS.md"), ...(await walk(join(root, "examples")))];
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
