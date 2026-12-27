# OCTOPUS INVADERS

Vanilla JavaScript + HTML5 Canvas vertical space shooter — single-file standalone HTML, no libraries, no build step, no external assets.

**Play online (any iPhone / Android / desktop browser):**
https://advonikdm.github.io/octopus-invaders/

The hosted page is `index.html`: all CSS and all 8 JS modules are inlined in dependency order (config → audio → particles → background → enemies → player → ui → game). Everything — pixel-art octopus enemies, stealth-fighter ship, parallax background, particles, UI and procedural Web Audio sounds — is generated in code.

## Controls

- **Desktop:** mouse moves the ship; hold left click for continuous rapid fire; ESC pauses/resumes.
- **iPhone / iPad / Android:** touch and drag steers the ship; holding a touch fires continuously; lifting stops fire. Audio initializes on the first touch gesture.
- **Start / restart:** click or tap the start / game over screen.

## Gameplay

- Four pixelated octopus enemy types: small (pink, sine-wave), medium (blue, ink blobs + splits into 2 babies + drops unleash orb), baby (cyan, fast fragile), boss (purple, 8 tentacles reaching toward player, multi-phase health bar, escalating ink barrage).
- Boss every 5 levels with a mini-swarm rush before it.
- Upgrade tiers every 3 levels: tier 1 single cannon, tier 2 dual cannons, tier 3 triple spread, tier 4 homing missiles + spread.
- UNLEASH mode: collect glowing orb → 5 seconds of massive spread beams, white-hot ship, chain-reaction explosions, 3× score, chromatic aberration, shrinking green countdown ring.
- HUD: SCORE left, LEVEL center, COMBO right at y=40 (20px monospace); health bar bottom center; unleash meter; boss multi-phase bar.
- Hit feedback: 3-frame white flash, sparks, floating yellow damage numbers, hit sound.
- Game over screen shows final score, level reached, enemies killed; click/tap to restart.

## Local standalone file

`OCTOPUS_INVADERS.html` is the same single-file build. On Windows, double-click it to open directly in the browser via `file://` (no server needed). On iPhone, Quick Look does not execute JavaScript — use the hosted URL above instead. On Android, Chrome can open a local HTML file, but the hosted URL is the reliable route on both platforms.
