import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const INSTALLER = join(REPO_ROOT, "install.mjs");

function runInstaller(args, cwd) {
  return spawnSync(process.execPath, [INSTALLER, ...args], { cwd, encoding: "utf8" });
}

test("installer bootstraps a new web project with pipeline, skills and next steps", () => {
  const root = mkdtempSync(join(tmpdir(), "gamedev-pipeline-install-web-"));
  const target = join(root, "My Game");
  try {
    const result = runInstaller(
      ["--platform", "web", "--target", target, "--title", "Installer Game", "--no-install"],
      root,
    );
    assert.equal(result.status, 0, result.stderr);
    const payload = JSON.parse(result.stdout);
    assert.equal(payload.ok, true);
    assert.equal(payload.mode, "bootstrap");
    assert.equal(payload.platform, "web");
    assert.equal(payload.projectRoot, target);
    assert.equal(payload.title, "Installer Game");
    assert.match(payload.nextStep, /npm run game:status/);
    assert.match(payload.nextStep, /playwright install chromium/);
    assert.ok(existsSync(join(target, "Tools/GamePipeline/gameflow.mjs")));
    assert.ok(existsSync(join(target, "Tools/GamePipeline/game-verify.mjs")));
    assert.ok(existsSync(join(target, "Tools/GamePipeline/check-web-build.mjs")));
    assert.ok(existsSync(join(target, ".agents/skills/threejs-game-production/SKILL.md")));
    assert.ok(existsSync(join(target, ".agents/skills/game-ui-ux/SKILL.md")));
    assert.equal(existsSync(join(target, ".agents/skills/unity-animation/SKILL.md")), false);
    assert.ok(existsSync(join(target, "docs/third-party/awesome-gamedev-agent-skills/LICENSE")));
    assert.ok(existsSync(join(target, "AGENTS.md")));
    assert.ok(existsSync(join(target, "GameDesign/contracts.json")));
    assert.ok(existsSync(join(target, "package.json")));
    assert.match(readFileSync(join(target, ".gitignore"), "utf8"), /^\.pi\/$/m);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("installer attaches pipeline to an existing project without overwriting user files", () => {
  const root = mkdtempSync(join(tmpdir(), "gamedev-pipeline-install-attach-"));
  try {
    mkdirSync(join(root, "src"), { recursive: true });
    writeFileSync(join(root, "package.json"), '{"name":"existing-game"}\n');
    writeFileSync(join(root, "README.md"), "# Existing README\n");
    writeFileSync(join(root, "src/main.ts"), "console.log('existing');\n");
    writeFileSync(join(root, ".gitignore"), "node_modules/\n");
    const result = runInstaller(["--platform", "web", "--target", root, "--attach"], root);
    assert.equal(result.status, 0, result.stderr);
    const payload = JSON.parse(result.stdout);
    assert.equal(payload.ok, true);
    assert.equal(payload.mode, "attach");
    assert.equal(payload.platform, "web");
    assert.equal(readFileSync(join(root, "README.md"), "utf8"), "# Existing README\n");
    assert.equal(readFileSync(join(root, "src/main.ts"), "utf8"), "console.log('existing');\n");
    assert.ok(existsSync(join(root, "Tools/GamePipeline/gameflow.mjs")));
    assert.ok(existsSync(join(root, "Tools/GamePipeline/check-web-build.mjs")));
    assert.ok(existsSync(join(root, ".agents/skills/threejs-game-production/SKILL.md")));
    assert.ok(existsSync(join(root, "docs/third-party/awesome-gamedev-agent-skills/LICENSE")));
    assert.match(readFileSync(join(root, ".gitignore"), "utf8"), /^\.pi\/$/m);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("installer auto-attaches in a non-empty current directory and bootstraps an empty one", () => {
  const root = mkdtempSync(join(tmpdir(), "gamedev-pipeline-install-auto-"));
  try {
    writeFileSync(join(root, "package.json"), '{"name":"auto-attach"}\n');
    const attached = runInstaller(["--no-install"], root);
    assert.equal(attached.status, 0, attached.stderr);
    assert.equal(JSON.parse(attached.stdout).mode, "attach");

    const empty = join(root, "empty-game");
    mkdirSync(empty);
    const bootstrapped = runInstaller(["--platform", "web", "--no-install"], empty);
    assert.equal(bootstrapped.status, 0, bootstrapped.stderr);
    const payload = JSON.parse(bootstrapped.stdout);
    assert.equal(payload.mode, "bootstrap");
    assert.equal(payload.title, "empty-game");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("installer reports help and rejects unsupported platform", () => {
  const help = runInstaller(["--help"], REPO_ROOT);
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /Usage:/);
  assert.match(help.stdout, /--attach/);

  const root = mkdtempSync(join(tmpdir(), "gamedev-pipeline-install-bad-"));
  try {
    const bad = runInstaller(["--platform", "godot", "--target", root], root);
    assert.notEqual(bad.status, 0);
    assert.match(bad.stderr, /unsupported platform/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
