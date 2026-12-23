#!/usr/bin/env node
/**
 * One-command installer for pi-gui-gamedev-pipline.
 *
 * Designed to be run by an AI agent after the user shares the repository URL:
 *   node install.mjs --platform web --target "<project-dir>" --title "<Title>" --git-init
 *   node install.mjs --platform unity --target "<project-dir>" --title "<Title>" --git-init
 *   node install.mjs --platform web --target "<existing-project>" --attach
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bootstrapWebProject } from "./scripts/web-game-pipeline/bootstrap-web-game.mjs";
import { bootstrapProject } from "./scripts/unity-game-pipeline/bootstrap-unity-project.mjs";
import { detectProjectPlatform } from "./scripts/unity-game-pipeline/game-platform.mjs";

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const UNITY_DIR = join(REPO_ROOT, "scripts/unity-game-pipeline");
const WEB_DIR = join(REPO_ROOT, "scripts/web-game-pipeline");
const THIRD_PARTY_REL = "docs/third-party/awesome-gamedev-agent-skills";

const PLATFORM_SKILLS = {
  web: [
    "threejs-game-production",
    "game-loop",
    "web-game-playtest",
    "threejs-scene-setup",
    "threejs-gltf-loading",
    "threejs-materials-lighting",
    "create-game-assets",
    "shader-programming",
    "audio-design",
    "game-ui-ux",
    "game-feel",
    "input-systems",
    "save-systems",
    "camera-systems",
    "game-visuals",
    "game-docs",
    "performance-optimization",
  ],
  unity: [
    "unity-game-production",
    "game-loop",
    "web-game-playtest",
    "unity-build-size",
    "create-game-assets",
    "shader-programming",
    "audio-design",
    "game-ui-ux",
    "game-feel",
    "input-systems",
    "save-systems",
    "camera-systems",
    "game-visuals",
    "game-docs",
    "performance-optimization",
    "unity-animation",
    "unity-physics",
    "unity-scriptableobjects",
    "unity-tilemap-2d",
    "unity-navmesh",
    "unity-mcp-skill",
  ],
};

export const INSTALL_HELP = `pi-gui-gamedev-pipline installer

Usage:
  node install.mjs --platform web|unity --target <dir> [--title <name>] [options]
  node install.mjs --platform web|unity --target <existing-dir> --attach

Modes:
  new project (default for a missing/empty target):
    Bootstraps a complete web or Unity project with AGENTS.md, GameDesign contracts,
    Tools/GamePipeline, .agents/skills and template source.
  attach (--attach, or target is an existing non-empty directory and --new is absent):
    Adds/updates Tools/GamePipeline, .agents/skills and third-party notices in an existing
    project without touching its game source, contracts or README. Use --new to force
    bootstrap mode instead.

Options:
  --platform web|unity   Target platform. Defaults to detection, then web.
  --target <dir>         Project directory (default: current directory).
  --title <name>         Game title for bootstrap mode (default: target folder name).
  --git-init             Initialize git in a bootstrapped project.
  --new                  Force bootstrap mode even if target exists non-empty.
  --attach               Force attach mode for an existing project.
  --install              Run npm install for a new web project (default for bootstrap).
  --no-install           Skip npm install for a new web project.
  --allow-planning       Bootstrap with planning placeholders allowed.
  --unity <Unity.exe>    Unity editor path for optional batch package resolution.
  --skip-resolve         Skip Unity package resolution even when --unity is passed.
  --help                 Show this help.

Result: JSON on stdout with mode, platform, projectRoot and nextStep; errors on stderr.`;

function parseArgs(argv) {
  const args = { positionals: [] };
  const booleanFlags = new Set([
    "attach",
    "new",
    "git-init",
    "install",
    "no-install",
    "allow-planning",
    "skip-resolve",
    "help",
  ]);
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === undefined) continue;
    if (!token.startsWith("--")) {
      args.positionals.push(token);
      continue;
    }
    const name = token.slice(2);
    if (booleanFlags.has(name)) {
      args[name] = true;
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) {
      throw new Error(`missing value for --${name}`);
    }
    args[name] = value;
    i += 1;
  }
  return args;
}

function isNonEmptyDirectory(path) {
  if (!existsSync(path) || !statSync(path).isDirectory()) return false;
  return readdirSync(path).length > 0;
}

function normalizePlatform(value) {
  if (value === undefined || value === null || value === "") return undefined;
  const normalized = String(value).trim().toLowerCase();
  if (normalized !== "web" && normalized !== "unity") {
    throw new Error(`unsupported platform "${value}"; use web or unity`);
  }
  return normalized;
}

function copySkillsAndDocs(projectRoot, platform) {
  const skillsRoot = join(projectRoot, ".agents", "skills");
  mkdirSync(skillsRoot, { recursive: true });
  for (const skill of PLATFORM_SKILLS[platform]) {
    const from = join(REPO_ROOT, ".agents", "skills", skill);
    if (!existsSync(from)) throw new Error(`bundled skill is missing: .agents/skills/${skill}`);
    cpSync(from, join(skillsRoot, skill), { recursive: true });
  }
  const notices = join(REPO_ROOT, ".agents", "skills", "THIRD_PARTY_NOTICES.md");
  if (!existsSync(notices))
    throw new Error("bundled .agents/skills/THIRD_PARTY_NOTICES.md is missing");
  cpSync(notices, join(skillsRoot, "THIRD_PARTY_NOTICES.md"));
  const thirdParty = join(REPO_ROOT, THIRD_PARTY_REL);
  mkdirSync(join(projectRoot, "docs", "third-party"), { recursive: true });
  cpSync(thirdParty, join(projectRoot, THIRD_PARTY_REL), { recursive: true });
}

function ensurePiIgnored(projectRoot) {
  const ignorePath = join(projectRoot, ".gitignore");
  const current = existsSync(ignorePath) ? readFileSync(ignorePath, "utf8") : "";
  if (/^\.pi\/$/m.test(current)) return;
  const next = `${current.trimEnd()}${current.trim() ? "\n" : ""}.pi/\n`;
  writeFileSync(ignorePath, next, "utf8");
}

function copyTools(projectRoot, platform) {
  const toolsDir = join(projectRoot, "Tools", "GamePipeline");
  mkdirSync(toolsDir, { recursive: true });
  for (const entry of readdirSync(UNITY_DIR, { withFileTypes: true })) {
    if (
      [
        "templates",
        "tests",
        "__pycache__",
        "bootstrap-unity-project.mjs",
        "contracts-template.mjs",
      ].includes(entry.name)
    ) {
      continue;
    }
    cpSync(join(UNITY_DIR, entry.name), join(toolsDir, entry.name), { recursive: true });
  }
  if (platform === "web") {
    cpSync(join(WEB_DIR, "check-web-build.mjs"), join(toolsDir, "check-web-build.mjs"));
  }
  return toolsDir;
}

function attachPipeline(projectRoot, platform) {
  if (!existsSync(projectRoot) || !statSync(projectRoot).isDirectory()) {
    throw new Error(`attach target must be an existing directory: ${projectRoot}`);
  }
  copyTools(projectRoot, platform);
  copySkillsAndDocs(projectRoot, platform);
  ensurePiIgnored(projectRoot);
  const nextStep =
    platform === "web"
      ? `Start or restart the agent session from ${projectRoot} so AGENTS.md and .agents/skills are loaded. Ensure package.json has pipeline scripts (see scripts/web-game-pipeline/templates/web-project/package.json in the installer repo), install Playwright Chromium if missing (npx playwright install chromium), then run npm run game:status and follow game:next until a fresh green npm run game:final.`
      : `Start or restart the agent session from ${projectRoot} so AGENTS.md and .agents/skills are loaded, then run node Tools/GamePipeline/gameflow.mjs status and follow next until a fresh green node Tools/GamePipeline/gameflow.mjs final. Keep the live Unity Editor open for tests and builds.`;
  return {
    ok: true,
    mode: "attach",
    platform,
    projectRoot,
    nextStep,
  };
}

export function runInstall(argv) {
  const args = parseArgs(argv);
  if (args.help) return { ok: true, help: INSTALL_HELP };

  const targetArg = args.target ?? ".";
  const projectRoot = resolve(process.cwd(), targetArg);
  const existingNonEmpty = isNonEmptyDirectory(projectRoot);
  if (args.attach && args.new) throw new Error("--attach and --new cannot be used together");

  const positionalPlatform = normalizePlatform(args.positionals[0]);
  const requestedPlatform = normalizePlatform(args.platform) ?? positionalPlatform;
  const detectedRaw = detectProjectPlatform(projectRoot);
  const detectedPlatform =
    detectedRaw === "web" || detectedRaw === "unity" ? detectedRaw : undefined;
  const platform = requestedPlatform ?? detectedPlatform ?? "web";
  const title =
    String(args.title ?? args.positionals[1] ?? basename(projectRoot) ?? "Game").trim() || "Game";

  const attachMode = args.attach === true || (existingNonEmpty && args.new !== true);
  if (attachMode) {
    return attachPipeline(projectRoot, platform);
  }

  if (platform === "web") {
    const installPackages = args["no-install"] ? false : args.install ? true : true;
    const result = bootstrapWebProject({
      target: projectRoot,
      title,
      gitInit: Boolean(args["git-init"]),
      installPackages,
      allowPlanning: Boolean(args["allow-planning"]),
    });
    const installHint = result.installed
      ? "Dependencies are installed."
      : `Run \`npm install\` in ${result.projectRoot}.`;
    return {
      ok: true,
      mode: "bootstrap",
      platform: "web",
      projectRoot: result.projectRoot,
      title: result.title,
      installed: result.installed,
      nextStep: `Start or restart the agent session from ${result.projectRoot} so AGENTS.md and .agents/skills are loaded. ${installHint} Run \`npx playwright install chromium\` if Chromium is missing, then run \`npm run game:status\` / \`npm run game:next\` and continue until a fresh green \`npm run game:final\`.`,
    };
  }

  const result = bootstrapProject({
    target: projectRoot,
    title,
    unity: args.unity,
    resolvePackages: Boolean(args.unity) && !args["skip-resolve"],
    gitInit: Boolean(args["git-init"]),
    allowPlanning: Boolean(args["allow-planning"]),
  });
  return {
    ok: true,
    mode: "bootstrap",
    platform: "unity",
    projectRoot: result.projectRoot,
    title: result.title,
    unity: result.unity,
    resolved: result.resolved,
    nextStep: `Open ${result.projectRoot} in Unity Editor once so Unity resolves packages. Start or restart the agent session from ${result.projectRoot} so AGENTS.md and .agents/skills are loaded, then run \`node Tools/GamePipeline/gameflow.mjs status\` / \`next\` and continue until a fresh green \`node Tools/GamePipeline/gameflow.mjs final\`. Keep the live Unity Editor open for tests and builds.`,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const result = runInstall(process.argv.slice(2));
    if (result.help) console.log(result.help);
    else console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
