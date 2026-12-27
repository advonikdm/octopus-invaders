/**
 * player.js — Ship rendering, mouse tracking, weapons, upgrade tiers, health, engine trail spawning.
 * Responsibility: pixel-art stealth fighter ship (F-117 style, grid fillRect), mouse lerp 0.35,
 * banking tilt animation, tier weapons (single/dual/triple spread/homing missiles), unleash beams,
 * thruster flame particles spawned every frame, unleash countdown ring.
 */

// Pixel ship grids: '.' empty, '#' gunmetal body, 'c' glow edge, 't' thruster flame, 'w' highlight.
const SHIP_GRIDS = {
  1: [
    '......#......',
    '.....###.....',
    '....#####....',
    '...#######...',
    '..#########..',
    '..#########..',
    '.###########.',
    '.###########.',
    '.###########.',
    '..#########..',
    '..c#######c..',
    '..c#######c..',
    '..##.....##..',
    '..#t.....t#..',
    '..#t.....t#..',
  ],
  2: [
    '.......#.......',
    '......###......',
    '.....#####.....',
    '....#######....',
    '...#########...',
    '..###########..',
    '.#############.',
    '.#############.',
    '..###########..',
    '..c#########c..',
    '..c#########c..',
    '..##.......##..',
    '..#t.......t#..',
    '..#t.......t#..',
    '..#t.......t#..',
  ],
  3: [
    '........#........',
    '.......###.......',
    '......#####......',
    '.....#######.....',
    '....#########....',
    '...###########...',
    '..#############..',
    '.###############.',
    '.###############.',
    '.###############.',
    '.###############.',
    '.c#############c.',
    '.c#############c.',
    '..#t.........t#..',
    '..#t.........t#..',
  ],
  4: [
    '.........#.........',
    '........###........',
    '.......#####.......',
    '......#######......',
    '.....#########.....',
    '....###########....',
    '...#############...',
    '..###############..',
    '.#################.',
    '.#################.',
    '.#################.',
    '.#################.',
    '.c###############c.',
    '.c###############c.',
    '..##...........##..',
    '..#t...........t#..',
  ],
};

const SHIP_CELL = 3;

class Player {
  constructor(game) {
    this.game = game;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.health = CONFIG.player.maxHealth;
    this.tier = 1;
    this.fireCooldown = 0;
    this.tiltDir = 0;
    this.tiltFramesLeft = 0;
    this.reset();
  }

  reset() {
    const w = this.game.canvas.width;
    const h = this.game.canvas.height;
    this.x = w / 2;
    this.y = h * CONFIG.player.startYOffset;
    this.vx = 0;
    this.health = CONFIG.player.maxHealth;
    this.tier = 1;
    this.fireCooldown = 0;
    this.tiltDir = 0;
    this.tiltFramesLeft = 0;
  }

  getTilt() {
    if (this.tiltFramesLeft <= 0) return 0;
    return this.tiltDir * CONFIG.player.bankAngle * (this.tiltFramesLeft / CONFIG.player.bankFrames);
  }

  update(dt, mouseX, mouseY, firing) {
    const cfg = CONFIG.player;
    const w = this.game.canvas.width;
    const h = this.game.canvas.height;

    // Mouse tracking with lerp factor 0.35 (per frame)
    const prevX = this.x;
    this.x += (mouseX - this.x) * cfg.lerpFactor;
    this.y += (mouseY - this.y) * cfg.lerpFactor;
    this.x = Math.max(24, Math.min(w - 24, this.x));
    this.y = Math.max(40, Math.min(h - 150, this.y));
    this.vx = this.x - prevX;

    // Banking tilt animation (2-3 frames)
    if (Math.abs(this.vx) > 0.8) {
      this.tiltDir = this.vx > 0 ? 1 : -1;
      this.tiltFramesLeft = cfg.bankFrames;
    } else if (this.tiltFramesLeft > 0) {
      this.tiltFramesLeft -= 1;
    }

    // Engine trail particles spawned EVERY frame behind the two rear thrusters
    const grid = SHIP_GRIDS[this.tier];
    const rows = grid.length, cols = grid[0].length;
    const halfW = cols * SHIP_CELL / 2;
    const halfH = rows * SHIP_CELL / 2;
    const tilt = this.getTilt();
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    let left = null, right = null;
    for (let r = rows - 3; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === 't') {
          const lx = -halfW + c * SHIP_CELL + SHIP_CELL / 2;
          const ly = -halfH + r * SHIP_CELL + SHIP_CELL / 2;
          if (lx < 0) {
            if (!left || ly > left.y) left = { x: lx, y: ly };
          } else {
            if (!right || ly > right.y) right = { x: lx, y: ly };
          }
        }
      }
    }
    if (left) {
      const wx = this.x + left.x * cos - left.y * sin;
      const wy = this.y + left.x * sin + left.y * cos;
      this.game.particles.spawnEngineTrail(wx, wy);
    }
    if (right) {
      const wx = this.x + right.x * cos - right.y * sin;
      const wy = this.y + right.x * sin + right.y * cos;
      this.game.particles.spawnEngineTrail(wx, wy);
    }

    // Continuous rapid fire while left click is held
    this.fireCooldown -= dt;
    if (firing && this.fireCooldown <= 0) {
      this.fireCooldown = cfg.fireIntervalMs / 1000;
      this.shoot();
    }
  }

  shoot() {
    const tier = this.tier;
    const level = this.game.level;
    const mobile = this.game.mobilePortrait;
    const spreadScale = mobile ? CONFIG.mobile.spreadScale : 1;
    const extraSpread = Math.min(0.35, CONFIG.upgrades.spreadPerLevel * level) * spreadScale;
    const grid = SHIP_GRIDS[tier];
    const noseY = this.y - (grid.length * SHIP_CELL) / 2 + 4;
    const speeds = CONFIG.bullets.speeds;
    const unleash = this.game.unleash.active;

    // Unleash mode: massive spread beams (narrower bunch on portrait phones)
    if (unleash) {
      const count = CONFIG.unleash.beamCount;
      const beamSpread = mobile ? CONFIG.mobile.unleashBeamSpread : CONFIG.unleash.beamSpread;
      for (let i = 0; i < count; i++) {
        const t = i / Math.max(1, count - 1) - 0.5;
        const angle = -Math.PI / 2 + t * beamSpread;
        this.game.spawnBullet(this.x, noseY, angle, speeds[4], CONFIG.bullets.beamWidth, CONFIG.palette.white, CONFIG.bullets.beamDamage, false, 'beam');
      }
      this.game.audio.laser(4);
      return;
    }

    if (tier === 1) {
      // Tier 1: basic ship, single cannon, cyan glow
      const angle = -Math.PI / 2 + (Math.random() * 2 - 1) * extraSpread;
      this.game.spawnBullet(this.x, noseY, angle, speeds[1], CONFIG.bullets.width, CONFIG.palette.cyan, CONFIG.bullets.damage, false, 'bullet');
    } else if (tier === 2) {
      // Tier 2: wider wings, dual cannons, green glow
      const base = CONFIG.upgrades.tierSpread[2] * spreadScale + extraSpread;
      const off = 6;
      this.game.spawnBullet(this.x - off, noseY, -Math.PI / 2 - base, speeds[2], CONFIG.bullets.width, CONFIG.palette.green, CONFIG.bullets.damage, false, 'bullet');
      this.game.spawnBullet(this.x + off, noseY, -Math.PI / 2 + base, speeds[2], CONFIG.bullets.width, CONFIG.palette.green, CONFIG.bullets.damage, false, 'bullet');
    } else if (tier === 3) {
      // Tier 3: full delta wing, triple spread shot, gold glow
      const base = CONFIG.upgrades.tierSpread[3] * spreadScale + extraSpread;
      for (const a of [-base, 0, base]) {
        this.game.spawnBullet(this.x, noseY, -Math.PI / 2 + a, speeds[3], CONFIG.bullets.width, CONFIG.palette.gold, CONFIG.bullets.damage, false, 'bullet');
      }
    } else {
      // Tier 4: final form, homing missiles + spread, white glow with rainbow edge shimmer
      const base = CONFIG.upgrades.tierSpread[4] * spreadScale + extraSpread;
      const angles = [-base, -base * 0.5, base * 0.5, base];
      for (let i = 0; i < angles.length; i++) {
        const homing = (i === 1 || i === 2);
        const color = homing ? CONFIG.palette.white : CONFIG.palette.cyan;
        const damage = homing ? CONFIG.bullets.missileDamage : CONFIG.bullets.damage;
        this.game.spawnBullet(this.x, noseY, -Math.PI / 2 + angles[i], speeds[4], CONFIG.bullets.width, color, damage, homing, homing ? 'missile' : 'bullet');
      }
    }
    this.game.audio.laser(tier);
  }

  render(ctx) {
    const tier = this.tier;
    const grid = SHIP_GRIDS[tier];
    const rows = grid.length, cols = grid[0].length;
    const totalW = cols * SHIP_CELL, totalH = rows * SHIP_CELL;
    const tilt = this.getTilt();
    const unleash = this.game.unleash.active;
    const tierGlow = CONFIG.player.glow['t' + tier];
    const glowColor = unleash ? '#FFFFFF' : (tier === 4 ? '#FFFFFF' : tierGlow);
    const bodyColor = unleash ? '#E6EEFF' : CONFIG.palette.body;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(tilt);
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = unleash ? 20 : (tier === 4 ? 12 : 8);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if (ch === '.') continue;
        let fill = bodyColor;
        if (ch === 'c') {
          if (tier === 4 && !unleash) {
            const hue = (this.game.time * 120 + c * 18 + r * 9) % 360;
            fill = `hsl(${hue}, 100%, 62%)`;
          } else {
            fill = unleash ? '#FFFFFF' : tierGlow;
          }
        } else if (ch === 't') {
          fill = unleash ? '#FFFFFF' : (Math.random() < 0.5 ? '#FF9F1C' : '#FFD166');
        } else if (ch === 'w') {
          fill = '#FFFFFF';
        }
        ctx.fillStyle = fill;
        ctx.fillRect(-totalW / 2 + c * SHIP_CELL, -totalH / 2 + r * SHIP_CELL, SHIP_CELL, SHIP_CELL);
      }
    }
    ctx.restore();

    // Unleash countdown ring around ship: green ring that shrinks as time runs out
    if (unleash) {
      const frac = Math.max(0, Math.min(1, this.game.unleash.timer / CONFIG.unleash.duration));
      const radius = CONFIG.unleash.ringRadiusEnd + (CONFIG.unleash.ringRadiusStart - CONFIG.unleash.ringRadiusEnd) * frac;
      ctx.save();
      ctx.strokeStyle = CONFIG.palette.green;
      ctx.shadowColor = CONFIG.palette.green;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Shield blue ring: slightly smaller than green ring, shrinks the same way
    if (this.game.shield.active) {
      const frac = Math.max(0, Math.min(1, this.game.shield.timer / CONFIG.shield.duration));
      const radius = this.game.shieldRadius();
      ctx.save();
      ctx.strokeStyle = CONFIG.shield.color;
      ctx.shadowColor = CONFIG.shield.color;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
