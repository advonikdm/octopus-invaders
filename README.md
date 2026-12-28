# OCTOPUS INVADERS

![OCTOPUS INVADERS — стартовый экран](docs/screenshot-menu.png)

![OCTOPUS INVADERS — игровой процесс](docs/screenshot-gameplay.png)

![OCTOPUS INVADERS — портретный режим смартфона](docs/screenshot-portrait.png)

![OCTOPUS INVADERS — защитная оболочка](docs/screenshot-shield.png)

![OCTOPUS INVADERS — пауза](docs/screenshot-pause.png)

Вертикальный космический шутер на **vanilla JavaScript + HTML5 Canvas**: без библиотек, без сборки, без внешних ассетов. Все пиксельные осьминоги, корабль, фон, частицы, UI и звуки генерируются кодом.

**Играть онлайн:** https://advonikdm.github.io/octopus-invaders/
**Репозиторий:** https://github.com/advonikdm/octopus-invaders

## Описание

OCTOPUS INVADERS — top-down вертикальный space shooter. Игрок управляет пиксельным stealth-кораблём (F-117-стиль), летит вверх по бесконечному прокручивающемуся звёздному фону и отбивает волны пиксельных осьминогов. Уровни бесконечные: количество врагов, скорость и пулевые паттерны растут с каждым уровнем. Каждые 3 уровня открывается новый tier корабля, каждые 5 уровней появляется босс-осьминог с фазами и щупальцами.

Игра полностью процедурная: нет картинок, шрифтов, звуковых файлов или CDN. Canvas-рендер, пиксель-арт сетки, частицы, параллакс и Web Audio синтезируются в коде.

## Возможности

- **4 типа пиксельных осьминогов** (рендер через `fillRect` по сеткам, не через гладкие arc):
  - **Small** (розовый, 2 щупальца) — базовый враг, движение по sine-волне.
  - **Medium** (синий, 4 щупальца) — стреляет ink-блобами в игрока, при смерти делится на 2 baby-осьминогов и дропает unleash-orb.
  - **Baby** (cyan, маленький) — появляется из medium, быстрый и хрупкий.
  - **Boss** (фиолетовый, 8 щупалец, размер 150) — каждые 5 уровней; щупальца тянутся к игроку, multi-phase health bar, ink-barrage усиливается по фазам. Перед боссом идёт mini-swarm rush из small-осьминогов.
- **Волны и уровни** — бесконечная прогрессия; паттерны `sineRow`, `columns`, `arc`, `zigzag`; скорость врагов растёт с уровнем.
- **Upgrade tiers каждые 3 уровня**:
  - Tier 1 — базовый корабль, single cannon, cyan glow.
  - Tier 2 — wider wings, dual cannons, green glow.
  - Tier 3 — full delta wing, triple spread shot, gold glow.
  - Tier 4 — final form, homing missiles + spread, white glow + rainbow edge shimmer.
- **UNLEASH mode** — сбор glowing orb pickup (дропают medium/boss) включает 5 секунд: massive spread beams, white-hot ship glow, chain-reaction explosions на всё задетое, 3× score multiplier, subtle chromatic aberration, green countdown ring вокруг корабля (сжимается).
- **Shield (3 consecutive yellow bonuses)** — при взятии 3 подряд жёлтых orb-бонусов активируется синяя защитная оболочка на 5 секунд: radius 38→14 (чуть меньше green ring 46→16), сжимается как green ring; блокирует ink blobs и при столкновении защищённого корабля здоровье корабля не меняется, а здоровье врага уменьшается; при 5 подряд жёлтых бонусах здоровье корабля полностью восстанавливается.
- **Score / combo** — серия убийств без получения урона повышает combo multiplier; урон сбрасывает combo.
- **Hit feedback** — враг вспыхивает белым на 3 кадра (`hitFlash`), 3–5 sparks, floating yellow damage number (`-10`, rising 60px за 1 секунду), hit sound.
- **Health / game over** — health bar внизу по центру; game over показывает final score, level reached, enemies killed; click/tap restart.
- **Эффекты** — screen shake (масштаб от размера врага), screen flash при уроне, chromatic aberration в unleash, green countdown ring.
- **Фон** — 4 слоя, всё скроллится **вниз**: stars (медленные точки), nebula clouds (transparent blobs), planets (far dim/small/slow, near bright/large/fast), occasional diagonal comet streaks; mouse-reactive depth offsets.
- **Частицы** — explosion (green core + rainbow dust), ink splatter, engine trails (каждый кадр), bullet trails (в цикле пуль), hit sparks, dust clouds, powerup sparkles.
- **Процедурный звук (Web Audio)** — laser pew, explosion noise + low rumble (масштаб от размера), hit noise, powerup ascending chime, unleash bass drone, boss warning alarm, pulsing boss music, subtle ambient hum.
- **HUD** — 20px monospace, baseline y=40: SCORE слева, LEVEL по центру, COMBO справа; health bar bottom center; unleash meter; boss multi-phase bar с маркерами фаз.
- **Start screen** — пульсирующий title, pixel-art preview всех 4 типов осьминогов, «CLICK TO START».
- **Pause** — ESC pause/resume overlay.
- **Touch controls** — iPhone/iPad/Android: `touchstart` start/restart + continuous fire, `touchmove` steering, `touchend` stop fire.

## Адаптация для смартфонов (портретный режим)

На смартфоне в вертикальном режиме экран узкий: корабль имеет меньший диапазон горизонтального движения, а разлет снарядов относительно ширины экрана становится слишком большим — обычные spread-снаряды и unleash-пучок перекрывают почти весь экран и убивают всех врагов сразу. Поэтому при `isMobilePortrait()` (touch-устройство + portrait + ширина экрана ≤ 700px) включаются отдельные tuning-правила из `CONFIG.mobile`:

- **Unleash beam spread сужен в 3.5 раза**: desktop `0.42 rad` → portrait `0.12 rad`. Пучок из 5 beam-снарядов имеет максимальное отклонение ±0.06 rad (desktop ±0.21 rad) и больше не перекрывает весь экран.
- **Tier spread сужен**: `spreadScale = 0.45`; tier 4 на portrait имеет max deviation 0.162 rad (desktop 0.36 rad), tier 3 — 0.135 rad. Обычные spread-снаряды не сбивают всех врагов автоматически.
- **Chain reaction уменьшен**: radius 65 (desktop 90), damage 20 (desktop 25), depth 2 (desktop 3). Соседний враг на расстоянии 100px на portrait не затрагивается chain-взрывом.
- **Враги адаптированы к узкому экрану**: size ×0.85, speed +15%, hp ×1.15; wave margin 30 (desktop 60) — враги распределены шире относительно ширины экрана, а меньший размер делает попадания сложнее.
- **UI portrait**: HUD font 16px monospace, title font автоматически уменьшается до 36px на ширине 390px, previews ×0.8, boss bar width `min(420, w-40)`, health/unleash bars `min(280, w-60)`, labels `TAP TO START` / `TAP TO RESTART` / `TAP TO RESUME`, короткий touch-hint.
- **Touch controls**: `touchstart` start/restart + continuous fire, `touchmove` steering, `touchend` stop fire.

## Защитная оболочка (shield)

При взятии **трёх подряд жёлтых бонусов** (orb pickup; `yellowStreak` 1→2→3) активируется синяя защитная оболочка на **5 секунд**. При взятии **пяти подряд жёлтых бонусов** (`yellowStreak` 1→2→3→4→5) здоровье корабля полностью восстанавливается до `maxHealth`, после чего streak сбрасывается. Streak сбрасывается при получении урона или пропущенном бонусе.

- **Синий круг вокруг корабля**: radius 38→14 (зелёный unleash-ring 46→16 — shield чуть меньшего диаметра), сжимается по timer fraction так же, как зелёный ring.
- **Патроны врага (ink blobs) не пробивают оболочку**: при касании shield boundary blob уничтожается, sparks, урон игроку не наносится.
- **Столкновение защищённого корабля с врагом**: здоровье корабля остаётся прежним, а здоровье врага уменьшается на `collisionDamage=25` (cooldown 0.8s, hitFlash 3 кадра, sparks, floating `-25`). Если hp врага ≤ 0 — `killEnemy` (explosion, score/combo, medium split/boss orb). Boss body и tentacle tips тоже уменьшают hp boss, не нанося урон кораблю.
- **5 секунд**: timer уменьшается каждый кадр; при 0 shield inactive, синий ring исчезает.
- **Тряска экрана уменьшена в 2 раза**: base 1.5 (было 3), perSize 0.06 (было 0.12), max 13 (было 26), gameover 9 (было 18); hitPlayer shake 3 (было 6); shield block shake 1 (было 2).

## Пауза (three-finger touch)

- **Три пальца на экране во время игры** → пауза (`state='paused'`, `firing=false`); на экране появляется кнопка **«Пауза»** с золотой рамкой и подсказкой.
- **Нажатие на кнопку «Пауза»** (touch или mouse) продолжает игру (`state='playing'`); нажатие вне кнопки оставляет паузу; ESC также ставит/снимает паузу.
- Кнопка: `min(220, w-60) × 56`, центр `h*0.50`; label «Пауза»; на portrait 390px label 65.98px, subtitle 272.7px — помещается.
- Проверено desktop 1258×622 и portrait 390×844 touch emulation: three-finger pause → paused; tap button → playing; tap outside → paused; ESC/mouse button работает.

## Лидерборд — не реализован

GitHub Pages (static hosting из репозитория) не поддерживает backend/database/server-side code; GitHub API для записи требует auth token (встраивать токен в клиент небезопасно); localStorage — per-device/per-origin, не общий лидерборд. Поэтому общий лидерборд нельзя хранить вместе с игрой по ссылке игры; по требованию пользователя лидерборд не реализован.

## Управление

| Платформа | Действие |
|---|---|
| Desktop | mouse move — корабль следует за курсором (lerp 0.35); hold left click — continuous rapid fire; ESC — pause/resume; click start/gameover screen — start/restart |
| iPhone / iPad / Android | touch and drag — steering; hold touch — continuous fire; lift — stop fire; tap start/gameover screen — start/restart |

## Запуск

### Онлайн (любой iPhone / Android / desktop)

Открыть hosted-страницу в Safari, Chrome или браузере Telegram:

**https://advonikdm.github.io/octopus-invaders/**

JavaScript выполняется, touch-управление работает. Это рекомендуемый способ для телефонов.

> Важно для iPhone: обычный переданный `.html`-файл не запустится — iOS Quick Look (Files/Mail/Telegram preview) показывает CSS, но **не выполняет JavaScript**, а Safari на iOS не открывает локальные файлы напрямую. Поэтому для iPhone нужен hosted URL (или HTML viewer/Shortcuts). На Android Chrome может открыть локальный HTML, но hosted URL надёжнее на обеих платформах.

### Один файл на Windows (без сервера/Python/Node)

`OCTOPUS_INVADERS.html` — self-contained standalone build: весь CSS и все 8 JS-модулей inline в одном `<script>`. Двойной клик — открывается в браузере через `file://`, запускается полная игра. Работает на любом Windows-компьютере с браузером (Edge/Chrome/Firefox).

### Мульти-файловый проект / локальный сервер

Из корня проекта:

```bash
python3 -m http.server 3001
```

Открыть `http://localhost:3001` (или LAN/Tailscale URL, если сервер работает на домашнем ПК). Никаких зависимостей устанавливать не нужно.

## Структура проекта

```
octopus-invaders/
├── index.html              # entry point: canvas + script imports в dependency order
├── OCTOPUS_INVADERS.html   # standalone single-file build (все CSS/JS inline)
├── README.md               # описание, запуск, структура, проверка
├── LICENSE                 # MIT
├── .gitignore
├── css/
│   └── styles.css          # fullscreen canvas, cursor hidden during gameplay, no-select, overflow hidden
├── js/
│   ├── config.js           # palette, speeds, enemy stats, sizes, tuning constants
│   ├── audio.js            # procedural Web Audio sounds
│   ├── particles.js        # explosion system, ink splatter, trails, sparks, dust, sparkles
│   ├── background.js       # 4-layer downward parallax + mouse-reactive depth
│   ├── enemies.js          # pixel octopus grids (fillRect), tentacles, waves, boss phases/tentacles, ink blobs
│   ├── player.js           # pixel stealth fighter, mouse lerp 0.35, tier weapons, health, banking tilt, engine trails
│   ├── ui.js               # HUD, health/unleash/boss bars, start/pause/gameover screens
│   └── game.js             # main loop, state machine, circle-to-circle collisions, damage numbers, shake/flash, unleash
└── docs/
    ├── screenshot-menu.png
    └── screenshot-gameplay.png
```

Scripts are classic `<script>` tags loaded in dependency order (`config > audio > particles > background > enemies > player > ui > game`), no ES modules, no bundler.

## Архитектура и технические детали

- Canvas dimensions set explicitly in `game.js init()` (`canvas.width = window.innerWidth`, `canvas.height = window.innerHeight`) and updated on `resize`, `visualViewport` resize, `orientationchange`; `ctx.imageSmoothingEnabled = false` keeps pixel-art crisp.
- Collision detection — circle-to-circle distance checks (`dx*dx + dy*dy < (r1+r2)*(r1+r2)`): bullet radius = bullet width, enemy radius = enemy size / 2, player-enemy contact radius = ship radius + 30px buffer; ink blobs vs player; boss tentacle tips vs player; orb pickup vs player.
- Octopus enemies rendered from 8×8 / 10×10 / 12×12 pixel grids via `ctx.fillRect` (cell size = enemy size / grid dimensions); bottom tentacle row toggles between frames for animation.
- Background layers scroll downward only (positive y); stars wrap at bottom; nebula/planets drift down; comets streak diagonally downward; mouse adds small depth offsets without sideways scrolling.
- `particles.draw(ctx)` called in main draw loop every frame; engine trails spawned every frame in `player.update()`; bullet trails spawned in bullet update loop; sparks at hit points; ink splatter on enemy death; explosions spawn green core + rainbow dust.
- Hit feedback: enemy flashes white for 3 frames (`hitFlash`), sparks, floating yellow damage number rising 60px over 1 second, hit sound.
- HUD layout: 20px monospace, baseline y=40 — SCORE at x=20, LEVEL centered, COMBO at right edge minus padding; health bar bottom center; unleash meter above health bar; boss multi-phase bar at top center.
- Audio initializes lazily on first user gesture (click/touch) via Web Audio API; all sounds synthesized (no files).

## Проверка

- `node --check` всех 8 JS-файлов — OK.
- HTTP 200 для всех файлов на локальном сервере `:3001`.
- Headless Chrome smoke-тест (file:// и hosted GitHub Pages): меню → клик/touch start → score 21, 8 врагов, 10 пуль, 140 частиц, audio running; ESC pause/resume; medium split → 2 baby + orb; orb collect → unleash 5s; chain reaction hp 30→5; boss level 5 (hp 680, 8 tentacle tips); unleash beams; tier 4 homing missiles; hit feedback (`hitFlash=3`, `-10`, `vy=-60`); background stars/nebula/planet move downward; comet vx/vy positive; gameover/restart; touch start/move/end.
- GitHub Pages: status `built`, URL отвечает 200; hosted страница мульти-файловая — 8 внешних скриптов (`js/config.js` … `js/game.js`), `css/styles.css` и `OCTOPUS_INVADERS.html` тоже 200.
- Portrait mobile smoke-тест (Chrome headless 390×844 + touch emulation): `mobilePortrait=true`, `touchUI=true`; unleash beams 5 шт., max deviation 0.06 rad (desktop 0.21 rad); tier 4 max deviation 0.162 rad; chain neighbor на 100px не задет (hp unchanged); boss size 127.5, hp 782, tentacle tips 8; UI metrics: title 316px, boss bar 350px, health bar 280px — всё помещается в 390px; touch start/move/end работает.
- Shield smoke-тест: 5 consecutive bonuses → steps `yellowStreak` 1→2→3→4→0; shield active at 3 (timer 5, radius 38); health 40→100 at 5; ink blob blocked (health 100, blobs 0); shield collision enemy hp 30→5, health 100, enemy alive, hitFlash 3, damage `-25`; second collision kills enemy (enemies 0, killed 1, score 30, shake 3.66); boss collision hp 600→550, health 100; tentacle collision hp 600→575, health 100; expire inactive; ring pixel blue `[35,68,93,255]`; hitShake 3, gameOverShake 9.
- Pause smoke-тест: desktop 1258×622 — three-finger touchStart → paused, firing false; tap outside button → paused; tap button → playing, firing false; ESC pause/resume; mouse button resume; mouse outside stays paused. Portrait 390×844 touch emulation — touchUI true, mobilePortrait true; three-finger pause → paused; tap button → playing; label «Пауза» 65.98px, subtitle 272.7px fits 390px.

## Лицензия

MIT — см. [LICENSE](LICENSE).

## Автор

Николай Романов — GitHub: [advonikdm](https://github.com/advonikdm)
