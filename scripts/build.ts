import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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

export async function buildPlugin(root: string): Promise<{
  version: string;
  sharedFiles: string[];
  skillsUpdated: string[];
}> {
  const pkgPath = join(root, "package.json");
  const pkg = JSON.parse(await readFile(pkgPath, "utf8")) as {
    name: string;
    version: string;
  };

  if (!pkg.name || !pkg.version) {
    throw new Error("package.json must declare both 'name' and 'version'.");
  }

  // 1. Collect canonical shared/*.md files
  const sharedDir = join(root, "shared");
  const sharedEntries = await readdir(sharedDir, { withFileTypes: true });
  const sharedFiles = sharedEntries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => entry.name)
    .sort();

  if (sharedFiles.length === 0) {
    throw new Error(`No markdown files found in ${sharedDir}`);
  }

  // 2. Sync shared/*.md into every skills/<skill>/references/shared/
  const skillsDir = join(root, "skills");
  const skillsUpdated: string[] = [];

  if (await pathExists(skillsDir)) {
    const skillEntries = await readdir(skillsDir, { withFileTypes: true });
    const skillNames = skillEntries
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
      .map((entry) => entry.name)
      .sort();

    for (const skillName of skillNames) {
      const targetSharedDir = join(skillsDir, skillName, "references", "shared");
      await rm(targetSharedDir, { recursive: true, force: true });
      await mkdir(targetSharedDir, { recursive: true });

      for (const fileName of sharedFiles) {
        await copyFile(join(sharedDir, fileName), join(targetSharedDir, fileName));
      }

      // Sync SKILL.md frontmatter metadata.version with package.json when present
      const skillMdPath = join(skillsDir, skillName, "SKILL.md");
      if (await pathExists(skillMdPath)) {
        const rawSkillMd = await readFile(skillMdPath, "utf8");
        const fmMatch = /^(---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/.exec(rawSkillMd);
        if (fmMatch) {
          const updatedFm = fmMatch[2].replace(
            /(^|\r?\n)(metadata:\r?\n(?:[ \t]+[^\r\n]+\r?\n)*?[ \t]+version:[ \t]*)(["']?)([^"'\r\n]+)\3/,
            (_m, lead: string, prefix: string, quote: string) =>
              `${lead}${prefix}${quote || '"'}${pkg.version}${quote || '"'}`,
          );
          if (updatedFm !== fmMatch[2]) {
            const updatedSkillMd = fmMatch[1] + updatedFm + fmMatch[3] + rawSkillMd.slice(fmMatch[0].length);
            await writeFile(skillMdPath, updatedSkillMd, "utf8");
          }
        }
      }

      skillsUpdated.push(skillName);
    }
  }

  // 3. Sync .codex-plugin/plugin.json version and name with package.json
  const codexPluginPath = join(root, ".codex-plugin", "plugin.json");
  if (await pathExists(codexPluginPath)) {
    const codexPlugin = JSON.parse(await readFile(codexPluginPath, "utf8")) as Record<string, unknown>;
    codexPlugin.name = pkg.name;
    codexPlugin.version = pkg.version;
    await writeFile(codexPluginPath, JSON.stringify(codexPlugin, null, 2) + "\n", "utf8");
  }

  // 4. Sync .agents/plugins/marketplace.json version and name with package.json
  const marketplacePath = join(root, ".agents", "plugins", "marketplace.json");
  if (await pathExists(marketplacePath)) {
    const marketplace = JSON.parse(await readFile(marketplacePath, "utf8")) as {
      name?: string;
      version?: string;
      plugins?: Array<{ name?: string; [key: string]: unknown }>;
      [key: string]: unknown;
    };
    marketplace.name = pkg.name;
    marketplace.version = pkg.version;
    if (Array.isArray(marketplace.plugins) && marketplace.plugins.length > 0) {
      marketplace.plugins[0].name = pkg.name;
    }
    await writeFile(marketplacePath, JSON.stringify(marketplace, null, 2) + "\n", "utf8");
  }

  return {
    version: pkg.version,
    sharedFiles,
    skillsUpdated,
  };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const root = parseRootArg(process.argv.slice(2));
  const result = await buildPlugin(root);
  console.log(
    `Built swift-super-review ${result.version}: synced ${result.sharedFiles.length} shared file(s) into ${result.skillsUpdated.length} skill(s) [${result.skillsUpdated.join(", ")}] and updated Codex manifests.`,
  );
}
