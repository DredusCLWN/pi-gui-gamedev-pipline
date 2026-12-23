# pi-gui-gamedev-pipline — Agent Context

This repository is a **self-contained installer and workflow** for an agentic, free-only game-development pipeline (Web / Three.js and Unity). It is designed so a user can give you only the git URL and you install and run the whole pipeline yourself.

## When the user gives you this repo URL

1. Clone this repository to a temporary folder (or use the already cloned checkout):
   ```powershell
   git clone <GIT_URL> "$env:TEMP/pi-gui-gamedev-pipline"
   ```
   On POSIX use `/tmp/pi-gui-gamedev-pipline`.
2. Read this `AGENTS.md` and `README.md` from the clone. Do not ask the user to install individual scripts, skills or Python/Node packages manually.
3. Choose the install mode from the user's request and project folder:
   - **New web game** (folder missing or empty):
     ```powershell
     node "<clone>/install.mjs" --platform web --target "<project-dir>" --title "<Game Title>" --git-init
     ```
     This bootstraps the project and runs `npm install` by default (`--no-install` only if the user asks to skip dependency installation). If npm install fails, report the exact error and fix/retry; do not pretend it succeeded.
   - **New Unity game**:
     ```powershell
     node "<clone>/install.mjs" --platform unity --target "<project-dir>" --title "<Game Title>" --git-init
     ```
     Add `--unity "<Unity.exe>"` only when the user asked for batch package resolution or a Unity path is known.
   - **Existing project**:
     ```powershell
     node "<clone>/install.mjs" --platform web --target "<project-dir>" --attach
     ```
     or `--platform unity`. Attach preserves the user's game source, README and contracts; it updates `Tools/GamePipeline`, `.agents/skills` and third-party notices.
   - If platform/title/folder are not specified: inspect the open workspace. If it already looks like a game project, detect platform automatically and use `--attach`; if it is a new/empty workspace, default to web, use the folder name as title unless the user already named the game. If a wrong guess would be destructive (existing Unity project vs new web), ask one short question with 2–3 options instead of guessing.
4. The installer prints JSON `{ ok, mode, platform, projectRoot, nextStep, ... }`. Check `ok: true` and exit code 0.
5. **Start or restart the agent session from the installed project root** so the project `AGENTS.md` and `.agents/skills/` are discovered (Pi searches context/skills from cwd upward). Never keep working from the parent folder after bootstrap.
6. Read the installed project `AGENTS.md` and follow its local-model operating card. For web, make sure Playwright Chromium is installed (`npx playwright install chromium`) if `npm run game:verify` / `test:e2e` needs it. For Unity, open the project in Unity Editor once; keep the live Editor open for tests/builds.
7. Run the project's phase driver and **do every phase in order**:
   - web: `npm run game:status`, `npm run game:next`
   - unity: `node Tools/GamePipeline/gameflow.mjs status`, `node Tools/GamePipeline/gameflow.mjs next`
8. Intake is mandatory: ask the user the project's intake questions (genre/theme/mood, gameplay/screen-flow, UI references/tone, audio style/cues, scope) and wait for real answers; record them with the user's real quote/timestamp and apply with the project command. Do not invent answers.
9. Work autonomously after intake: free-only real assets with provenance, coherent audio family and semantic UI, implementation, real Playwright/Unity evidence, checkpoints after green phases, and finally a fresh green `game:final` (`npm run game:final` for web, `node Tools/GamePipeline/gameflow.mjs final` for Unity). `game:gate final` is read-only validation of existing evidence; `game:final` is the canonical completion run.
10. Do not modify files inside `Tools/GamePipeline/` or weaken gates/tests. Do not use paid asset/generation APIs, Unity Asset Store automation, or voice/dialogue features unless the user explicitly adds them in a future scope.

## Repository maintenance

- Run `npm test` and `npm run format:check` in this repo before committing changes.
- Keep `.agents/skills/` and `docs/third-party/` intact (Apache-2.0 notices); pipeline scripts live under `scripts/unity-game-pipeline/` and `scripts/web-game-pipeline/`.
- The installer is `install.mjs`; its tests live in `tests/install.test.mjs`.
- License: MIT for pipeline code; imported skills are Apache-2.0 as noted in `docs/third-party/awesome-gamedev-agent-skills/`.
