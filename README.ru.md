# pi-gui-gamedev-pipline

[English](README.md) | **Русский**

Версия **0.1.0**

Самостоятельный **free-only** агентный пайплайн разработки игр: от идеи и intake до готовой игры, реальных ассетов с provenance, Playwright-проверок, UI/audio coherence и финального гейта. Вынесен из PIGUI в отдельный репозиторий и работает без PIGUI.

Поддерживаются два направления:

- **Web**: strict TypeScript + Vite + Three.js (универсальный web, Playwright capture/verify).
- **Unity**: Unity `6000.3.24f1`, Unity MCP, EditMode/PlayMode тесты + High-stripping WebGL build.

## Главный сценарий: пользователь просто даёт агенту ссылку на этот git

Пользователь копирует ссылку на репозиторий и пишет своему агенту примерно так:

```text
Установи игровой пайплайн pi-gui-gamedev-pipline из <GIT_URL> в мой проект.
Клонируй репозиторий во временную папку, прочитай его AGENTS.md и установи всё сам.
Платформа: web (или unity). Папка проекта: <путь>. Название игры: <название>.
Дальше веди проект по пайплайну до зелёного финального гейта.
```

Агент сам делает:

1. `git clone <GIT_URL>` во временную папку (или скачивает архив).
2. Читает `AGENTS.md` / этот `README.ru.md` репозитория.
3. Запускает установщик:
   - **новая web-игра**:
     ```powershell
     node <repo>/install.mjs --platform web --target "<путь>" --title "<название>" --git-init
     ```
     По умолчанию установщик сразу выполняет `npm install` (отключить: `--no-install`).
   - **новая Unity-игра**:
     ```powershell
     node <repo>/install.mjs --platform unity --target "<путь>" --title "<название>" --git-init
     ```
     При необходимости можно передать `--unity "<путь к Unity.exe>"` для batch-резолва пакетов.
   - **существующий проект**:
     ```powershell
     node <repo>/install.mjs --platform web --target "<путь>" --attach
     ```
     или `--platform unity`. Установщик обновит `Tools/GamePipeline`, `.agents/skills` и third-party notices, не трогая исходники, контракты и README проекта.
4. Перезапускает агентскую сессию уже из корня проекта, чтобы подхватились проектные `AGENTS.md` и `.agents/skills/`.
5. При необходимости ставит браузер: `npx playwright install chromium`.
6. Работает по фазам проекта: `npm run game:status` / `npm run game:next` (web) или `node Tools/GamePipeline/gameflow.mjs status` / `next` (Unity), один раз задаёт обязательные intake-вопросы пользователю, затем идёт до свежего зелёного `game:final`.

Установщик можно запускать без аргументов в папке проекта: в непустой директории он сработает как `--attach`, в пустой/новой — создаст web-проект с именем папки.

## Что устанавливается в проект

- `Tools/GamePipeline/` — детерминированные скрипты: `gameflow.mjs`, asset broker/manifest, license report, `check-assets`, `check-production-assets`, `check-audio-contract`, `check-ui-contract`, `check-ui-coherence`, `check-game-contracts`, `game-capture`, `game-verify`, `check-web-build`, Unity evidence.
- `GameDesign/` — контракты, style bible, intake, решения, evidence (создаются для новой игры).
- `AGENTS.md` — операционная карточка и правила для локальных/облачных моделей.
- `.agents/skills/` — проектные и craft-скиллы (Three.js/Unity production, UI/UX, audio, visuals, assets, shaders, input, saves, camera, performance, Unity навыки).
- `docs/third-party/awesome-gamedev-agent-skills/` — Apache-2.0 лицензия, NOTICE и upstream-заметки.
- Шаблон исходников игры (для новой игры) или только инструменты/скиллы (для `--attach`).

## Команды установщика

```text
node install.mjs --platform web|unity --target <dir> [--title <name>] [options]
node install.mjs --platform web|unity --target <existing-dir> --attach
```

| Флаг                         | Назначение                                                    |
| ---------------------------- | ------------------------------------------------------------- |
| `--platform web\|unity`      | Платформа. По умолчанию определяется по проекту, иначе `web`. |
| `--target <dir>`             | Папка проекта (по умолчанию текущая).                         |
| `--title <name>`             | Название игры (по умолчанию имя папки).                       |
| `--git-init`                 | Инициализировать git при bootstrap.                           |
| `--attach`                   | Режим существующего проекта.                                  |
| `--new`                      | Принудительно создать новый проект.                           |
| `--install` / `--no-install` | Управлять `npm install` для новой web-игры.                   |
| `--allow-planning`           | Разрешить planning-заглушки при bootstrap.                    |
| `--unity <Unity.exe>`        | Unity editor для опционального резолва пакетов.               |
| `--skip-resolve`             | Не резолвить Unity-пакеты.                                    |
| `--help`                     | Показать справку.                                             |

Результат установщика — JSON в stdout: `{ ok, mode, platform, projectRoot, nextStep, ... }`; ошибки — в stderr и ненулевой exit code.

## Правила пайплайна (кратко)

- **Free-only**: только CC0/CC-BY/OFL/MIT/ISC/Apache и детерминированные генераторы; без платных API генерации (Unity `generate_model`/`generate_image`/`generate_audio` запрещены).
- **Intake обязателен до ТЗ/кода**: жанр, тема, настроение, gameplay/screen-flow, UI, audio, scope + подтверждение пользователя с цитатой и timestamp.
- **Пайплайн ведёт модель**: фазы `intake → style → assets → gameplay → evidence → final`; финальный гейт нельзя обойти частичными проверками.
- **Реальные доказательства**: Playwright-скриншоты всех ключевых состояний, `captures.json`/`verify-report.json`/`perf-report.json` с `buildHash`, проверка шрифтов/иконок/звука/объёма/controls/адаптива.
- **Audio/UI coherence**: один звуковой family/timbre, WAV-метрики brightness/noise, семантические роли иконок с `data-ui-role`, палитра из реальных PNG-референсов (tolerance `[20, 75]`).
- **Безопасные коммиты**: `game:checkpoint` не коммитит сгенерированные артефакты и `.pi/`, отклоняет секреты; `game:gate final` — read-only проверка существующих доказательств; `game:final` — полный канонический прогон.

## Разработка и проверка

```powershell
npm install
npm test
npm run format:check
```

Пайплайн-тесты используют только встроенные модули Node.js (и `typescript` для проверки шаблона web-проекта). Реальные Playwright-прогоны запускаются в созданных проектах после установки зависимостей и браузера.

## Структура

```text
install.mjs                         # установщик по git-ссылке (bootstrap / attach)
AGENTS.md                           # инструкция для агента-установщика
scripts/unity-game-pipeline/        # общие и Unity-скрипты, шаблоны, тесты
scripts/web-game-pipeline/          # web-bootstrap, check-web-build, шаблон web-проекта
.agents/skills/                     # скиллы пайплайна и craft-скиллы
docs/third-party/                   # Apache-2.0 уведомления импортированных скиллов
tests/install.test.mjs              # тесты установщика
```

## Лицензия

MIT для кода пайплайна (см. `LICENSE`). Импортированные игровые скиллы — Apache-2.0 (`docs/third-party/awesome-gamedev-agent-skills/`).
