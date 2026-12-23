# pi-gui-gamedev-pipline

**English** | [Русский](README.ru.md)

Version **0.1.0**

A self-contained **free-only** agentic game-development pipeline: from idea and intake to a finished game, real assets with provenance, Playwright checks, UI/audio coherence and a final gate. Extracted from PIGUI into a standalone repository and works without PIGUI.

Supported tracks:

- **Web**: strict TypeScript + Vite + Three.js (universal web, Playwright capture/verify).
- **Unity**: Unity `6000.3.24f1`, Unity MCP, EditMode/PlayMode tests + High-stripping WebGL build.

## Main workflow: give your agent the git link

A user copies the repository URL and tells their agent something like:

```text
Install the pi-gui-gamedev-pipline game pipeline from <GIT_URL> into my project.
Clone the repository into a temporary folder, read its AGENTS.md, and install everything yourself.
Platform: web (or unity). Project folder: <path>. Game title: <title>.
Then drive the project through the pipeline until the final gate is green.
```

The agent does the rest:

1. `git clone <GIT_URL>` into a temporary folder (or downloads the archive).
2. Reads the repository `AGENTS.md` / this `README.md`.
3. Runs the installer:
   - **new web game**:
     ```powershell
     node <repo>/install.mjs --platform web --target "<path>" --title "<title>" --git-init
     ```
     Runs `npm install` by default (skip with `--no-install`).
   - **new Unity game**:
     ```powershell
     node <repo>/install.mjs --platform unity --target "<path>" --title "<title>" --git-init
     ```
     Optionally pass `--unity "<Unity.exe>"` for batch package resolution.
   - **existing project**:
     ```powershell
     node <repo>/install.mjs --platform web --target "<path>" --attach
     ```
     or `--platform unity`. The installer updates `Tools/GamePipeline`, `.agents/skills` and third-party notices without touching the project's game source, contracts or README.
4. Restarts the agent session from the project root so the project `AGENTS.md` and `.agents/skills/` are discovered.
5. Installs Playwright Chromium when needed: `npx playwright install chromium`.
6. Follows the project phases with `npm run game:status` / `npm run game:next` (web) or `node Tools/GamePipeline/gameflow.mjs status` / `next` (Unity), asks the mandatory intake questions once, and continues until a fresh green `game:final`.

The installer can also run without arguments inside a project folder: in a non-empty directory it behaves as `--attach`; in an empty/new directory it creates a web project named after the folder.

## What the installer adds to a project

- `Tools/GamePipeline/` — deterministic scripts: `gameflow.mjs`, asset broker/manifest, license report, `check-assets`, `check-production-assets`, `check-audio-contract`, `check-ui-contract`, `check-ui-coherence`, `check-game-contracts`, `game-capture`, `game-verify`, `check-web-build`, Unity evidence checks.
- `GameDesign/` — contracts, style bible, intake, decisions and evidence (created for a new game).
- `AGENTS.md` — operating card and rules for local/cloud models.
- `.agents/skills/` — production and craft skills (Three.js/Unity production, UI/UX, audio, visuals, assets, shaders, input, saves, camera, performance, Unity skills).
- `docs/third-party/awesome-gamedev-agent-skills/` — Apache-2.0 license, NOTICE and upstream notes.
- Starter game template (for a new game), or tools/skills only (for `--attach`).

## Installer CLI

```text
node install.mjs --platform web|unity --target <dir> [--title <name>] [options]
node install.mjs --platform web|unity --target <existing-dir> --attach
```

| Flag                         | Purpose                                                           |
| ---------------------------- | ----------------------------------------------------------------- |
| `--platform web\|unity`      | Target platform. Auto-detected from the project, otherwise `web`. |
| `--target <dir>`             | Project directory (default: current directory).                   |
| `--title <name>`             | Game title for bootstrap (default: folder name).                  |
| `--git-init`                 | Initialize git for a bootstrapped project.                        |
| `--attach`                   | Install into an existing project.                                 |
| `--new`                      | Force bootstrap mode even if the target is non-empty.             |
| `--install` / `--no-install` | Control `npm install` for a new web project.                      |
| `--allow-planning`           | Allow planning placeholders during bootstrap.                     |
| `--unity <Unity.exe>`        | Unity editor path for optional package resolution.                |
| `--skip-resolve`             | Skip Unity package resolution.                                    |
| `--help`                     | Show usage.                                                       |

The installer prints JSON to stdout (`{ ok, mode, platform, projectRoot, nextStep, ... }`) and errors to stderr with a non-zero exit code.

## Pipeline rules (summary)

- **Free-only**: CC0/CC-BY/OFL/MIT/ISC/Apache assets and deterministic generators only; no paid generation APIs (Unity `generate_model`/`generate_image`/`generate_audio` are forbidden).
- **Intake before TZ/code**: genre, theme, mood, gameplay/screen-flow, UI, audio and scope, confirmed by the user with a real quote and timestamp.
- **The pipeline leads the model**: phases `intake → style → assets → gameplay → evidence → final`; the final gate cannot be bypassed with partial checks.
- **Real evidence**: Playwright screenshots for every key state, `captures.json` / `verify-report.json` / `perf-report.json` with `buildHash`, checks for fonts, icons, audio, budget, controls and responsive layout.
- **Audio/UI coherence**: one sound family/timbre, measured WAV brightness/noise limits, semantic icon roles marked with `data-ui-role`, palette grounded in real PNG references (tolerance `[20, 75]`).
- **Safe commits**: `game:checkpoint` excludes generated artifacts and `.pi/` and rejects secrets; `game:gate final` is a read-only check of existing evidence; `game:final` is the canonical full run.

## Development and verification

```powershell
npm install
npm test
npm run format:check
```

The pipeline tests use Node.js built-ins (plus `typescript` to validate the web template). Real Playwright runs happen in generated projects after installing dependencies and the browser.

## Repository layout

```text
install.mjs                         # git-URL installer (bootstrap / attach)
AGENTS.md                           # instructions for the installer agent
scripts/unity-game-pipeline/        # shared and Unity scripts, templates, tests
scripts/web-game-pipeline/          # web bootstrap, check-web-build, web project template
.agents/skills/                     # pipeline and craft skills
docs/third-party/                   # Apache-2.0 notices for imported skills
tests/install.test.mjs              # installer tests
```

## License

MIT for the pipeline code (see `LICENSE`). Imported game skills are Apache-2.0 (`docs/third-party/awesome-gamedev-agent-skills/`).
