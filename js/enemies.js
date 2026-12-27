/**
 * enemies.js — Pixelated octopus enemy types, wave spawning, boss logic.
 * Responsibility: grid-based fillRect octopus rendering (NOT smooth arcs), tentacle animation,
 * enemy movement/attacks (small sine, medium ink + split, baby rush, boss phases/tentacles),
 * ink blobs, and level wave queues.
 */

// Pixel grids: '.' empty, '#' body, 'e' eye. Bottom row toggles between frames for tentacle animation.
const OCTOPUS_GRIDS = {
  small: {
    rows: [
      '..####..',
      '.######.',
      '.######.',
      '#ee##ee#',
      '########',
      '.######.',
      '#.#..#.#',
      '#..#..#.',
    ],
    bottomAlt: '.#..#.#.',
  },
  medium: {
    rows: [
      '..######..',
      '.########.',
      '.########.',
      '#ee####ee#',
      '##########',
      '.########.',
      '#..#..#..#',
      '#..#..#..#',
      '#..#..#..#',
      '#..#..#..#',
    ],
    bottomAlt: '.#..#..#.#',
  },
  baby: {
    rows: [
      '..####..',
      '.######.',
      '.######.',
      '#ee##ee#',
      '########',
      '.######.',
      '#.#..#.#',
      '#..#..#.',
    ],
    bottomAlt: '.#..#.#.',
  },
  boss: {
    rows: [
      '...######...',
      '..########..',
      '.##########.',
      '.##########.',
      '#ee######ee#',
      '############',
      '.##########.',
      '##.##.##.##.',
      '##.##.##.##.',
      '##.##.##.##.',
      '##.##.##.##.',
      '##.##.##.##.',
    ],
    bottomAlt: '.##.##.##.##',
  },
};

const INK_BLOB_GRID = [
  '..##..',
  '.####.',
  '######',
  '######',
  '.####.',
  '..##..',
];

/**
 * Draw one pixel-grid octopus centered at (x, y) with the given size.
 * Cell size is derived from size / grid dimensions; every filled cell is a fillRect.
 * opts: { flash, bottomRow, glow, glowBlur }
 */
function drawOctopusGrid(ctx, grid, x, y, size, color, opts) {
  opts = opts || {};
  const rows = grid.length;
  const cols = grid[0].length;
  const cellW = size / cols;
  const cellH = size / rows;
  const ox = x - size / 2;
  const oy = y - size / 2;
  const flash = opts.flash === true;
  const bottomRow = opts.bottomRow || null;
  const glow = opts.glow || null;
  const glowBlur = opts.glowBlur || 0;

  ctx.save();
  if (glow && glowBlur > 0) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = glowBlur;
  }
  for (let r = 0; r < rows; r++) {
    const rowStr = (r === rows - 1 && bottomRow) ? bottomRow : grid[r];
    for (let c = 0; c < cols; c++) {
      const ch = rowStr[c];
      if (ch === '.' || ch === undefined) continue;
      if (flash) ctx.fillStyle = '#FFFFFF';
      else if (ch === 'e') ctx.fillStyle = CONFIG.palette.eye;
      else ctx.fillStyle = color;
      ctx.fillRect(ox + c * cellW, oy + r * cellH, cellW, cellH);
    }
  }
  ctx.restore();
}

class EnemyManager {
  constructor(game) {
    this.game = game;
    this.enemies = [];
    this.inkBlobs = [];
    this.waveQueue = [];
    this.level = 1;
    this.boss = null;
    this.clearTimer = 0;
  }

  reset() {
    this.enemies = [];
    this.inkBlobs = [];
    this.waveQueue = [];
    this.boss = null;
    this.clearTimer = 0;
  }

  /** Build wave queues for the given level. Boss levels get a mini-swarm rush then the boss. */
  beginLevel(level) {
    this.level = level;
    this.waveQueue = [];
    this.clearTimer = 0;
    this.boss = null;
    const w = this.game.canvas.width;
    const bossLevel = (level % CONFIG.boss.everyLevels === 0);

    if (bossLevel) {
      // Mini-swarm of fast small octopi rushes in right before the boss wave
      const margin = this.game.mobilePortrait ? CONFIG.mobile.waveMargin : 60;
      for (let i = 0; i < CONFIG.waves.rushCount; i++) {
        const x = margin + (i / Math.max(1, CONFIG.waves.rushCount - 1)) * (w - margin * 2);
        this.waveQueue.push({
          type: 'small',
          x,
          delay: i * CONFIG.waves.staggerMs / 1000,
          params: { amp: 24, freq: 0.05, phase: i * 0.8 },
        });
      }
      this.waveQueue.push({
        type: 'boss',
        x: w / 2,
        delay: CONFIG.waves.rushDelayMs / 1000,
        params: {},
      });
      return;
    }

    const patterns = ['sineRow', 'columns', 'arc', 'zigzag'];
    for (let wi = 0; wi < CONFIG.waves.wavesPerLevel; wi++) {
      const pattern = patterns[(level + wi) % patterns.length];
      const count = Math.min(CONFIG.waves.maxCount, CONFIG.waves.baseCount + level * CONFIG.waves.countPerLevel);
      const margin = this.game.mobilePortrait ? CONFIG.mobile.waveMargin : 60;
      for (let i = 0; i < count; i++) {
        let type = 'small';
        if (i % 5 === 4) type = 'medium';
        else if (i % 7 === 6) type = 'baby';
        let x;
        if (pattern === 'columns') {
          const colsN = 5;
          x = margin + ((i % colsN) / (colsN - 1)) * (w - margin * 2);
        } else {
          x = margin + (i / Math.max(1, count - 1)) * (w - margin * 2);
        }
        let params = {};
        if (pattern === 'sineRow') params = { amp: 46, freq: 0.035, phase: i * 0.5 };
        else if (pattern === 'columns') params = { amp: 10, freq: 0.02, phase: i * 0.3 };
        else if (pattern === 'arc') params = { amp: 34, freq: 0.03, phase: (i / count) * Math.PI * 2 };
        else params = { amp: 22, freq: 0.06, phase: i * 1.1 };
        this.waveQueue.push({
          type,
          x,
          delay: wi * 1.1 + i * CONFIG.waves.staggerMs / 1000,
          params,
        });
      }
    }
  }

  makeEnemy(type, x, delay, params) {
    const mobile = this.game.mobilePortrait;
    const sizes = CONFIG.enemies.sizes;
    const size = sizes[type] * (mobile ? CONFIG.mobile.enemyScale : 1);
    const stats = CONFIG.enemies[type];
    const speedScale = 1 + this.level * CONFIG.enemies.levelSpeedScale + (mobile ? CONFIG.mobile.enemySpeedBonus : 0);
    const hpBase = type === 'boss'
      ? CONFIG.enemies.boss.hp + Math.floor(this.level / CONFIG.boss.everyLevels) * 80
      : stats.hp;
    const hp = hpBase * (mobile ? CONFIG.mobile.enemyHpScale : 1);
    const speed = stats.speed * speedScale;
    return {
      type, x, y: -size, size, hp, maxHp: hp, color: stats.color,
      score: stats.score, speed, hitFlash: 0, spawnDelay: delay, age: 0,
      baseX: x,
      sineAmp: (params && params.amp !== undefined) ? params.amp : (stats.sineAmp || 0),
      sineFreq: (params && params.freq !== undefined) ? params.freq : (stats.sineFreq || 0.03),
      phaseOffset: (params && params.phase !== undefined) ? params.phase : Math.random() * Math.PI * 2,
      animOffset: Math.random() * 2,
      inkTimer: stats.inkInterval ? stats.inkInterval * (0.4 + Math.random() * 0.6) : 0,
      contactCooldown: 0,
      zigzag: stats.zigzag || 0,
      bossPhase: 1,
      tentacleTips: [],
      tentacleCooldown: 0,
      inkBarrageTimer: 0,
    };
  }

  /** Spawn a baby octopus directly (used when a medium octopus splits on death). */
  spawnBaby(x, y, offset) {
    const stats = CONFIG.enemies.baby;
    const speedScale = 1 + this.level * CONFIG.enemies.levelSpeedScale + (this.game.mobilePortrait ? CONFIG.mobile.enemySpeedBonus : 0);
    const baby = this.makeEnemy('baby', x + offset, 0, { amp: 14, freq: 0.08, phase: Math.random() * Math.PI * 2 });
    baby.y = y;
    baby.speed = stats.speed * speedScale;
    baby.spawnDelay = 0;
    baby.age = 0;
    this.enemies.push(baby);
    return baby;
  }

  spawnInkBlob(x, y, targetX, targetY, color, size, speed) {
    const ang = Math.atan2(targetY - y, targetX - x);
    this.inkBlobs.push({
      x, y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      size, color, life: 4.5,
    });
  }

  updateBoss(e, dt, step, player) {
    const cfg = CONFIG.enemies.boss;
    const hoverY = cfg.hoverY;

    // Descend from top, then hover and sway horizontally
    if (e.y < hoverY) {
      e.y += e.speed * step;
      if (e.y >= hoverY) e.y = hoverY;
    } else {
      e.y = hoverY + Math.sin(e.age * 1.6) * 8;
      e.x = this.game.canvas.width / 2 + Math.sin(e.age * 0.7) * 46;
    }

    // Multi-phase health bar logic
    const frac = e.hp / e.maxHp;
    const th = CONFIG.boss.phaseThresholds;
    const phase = frac > th[0] ? 1 : frac > th[1] ? 2 : 3;
    if (phase !== e.bossPhase) {
      e.bossPhase = phase;
      this.game.audio.bossWarning();
    }

    // Tentacles visually reach toward the player (tips stored for collision checks)
    const bottomY = e.y + e.size / 2 - 8;
    const dx = player.x - e.x;
    const dy = player.y - bottomY;
    const baseAng = Math.atan2(dy, dx);
    const tips = [];
    const reach = cfg.tentacleReach * (this.game.mobilePortrait ? CONFIG.mobile.enemyScale : 1);
    for (let i = 0; i < 8; i++) {
      const ang = baseAng + (i - 3.5) * 0.17;
      const len = reach * (0.62 + 0.38 * Math.sin(e.age * 3.2 + i * 1.1));
      tips.push({ x: e.x + Math.cos(ang) * len, y: bottomY + Math.sin(ang) * len });
    }
    e.tentacleTips = tips;

    // Ink barrage attack patterns, escalating per phase
    e.inkBarrageTimer -= dt;
    if (e.inkBarrageTimer <= 0) {
      const inkSpeed = cfg.inkSpeed * (1 + this.level * 0.05);
      if (phase === 1) {
        e.inkBarrageTimer = 1.0;
        this.spawnInkBlob(e.x, bottomY, player.x, player.y, e.color, cfg.inkSize, inkSpeed);
      } else if (phase === 2) {
        e.inkBarrageTimer = 0.8;
        const ang = Math.atan2(player.y - bottomY, player.x - e.x);
        for (let k = -2; k <= 2; k++) {
          const a = ang + k * 0.16;
          this.spawnInkBlob(e.x, bottomY, e.x + Math.cos(a) * 100, bottomY + Math.sin(a) * 100, e.color, cfg.inkSize, inkSpeed);
        }
      } else {
        e.inkBarrageTimer = 0.5;
        const ang = Math.atan2(player.y - bottomY, player.x - e.x);
        for (let k = -3; k <= 3; k++) {
          const a = ang + k * 0.2;
          this.spawnInkBlob(e.x, bottomY, e.x + Math.cos(a) * 100, bottomY + Math.sin(a) * 100, e.color, cfg.inkSize, inkSpeed);
        }
      }
    }
    if (e.tentacleCooldown > 0) e.tentacleCooldown -= dt;
  }

  update(dt) {
    const step = dt * 60;
    const w = this.game.canvas.width;
    const h = this.game.canvas.height;
    const player = this.game.player;

    // Spawn queued wave entries
    for (let i = this.waveQueue.length - 1; i >= 0; i--) {
      const q = this.waveQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        this.waveQueue.splice(i, 1);
        const e = this.makeEnemy(q.type, q.x, 0, q.params);
        if (q.type === 'boss') {
          e.inkBarrageTimer = 0.7;
          this.boss = e;
          this.game.audio.bossWarning();
          this.game.audio.bossMusicStart();
        }
        this.enemies.push(e);
      }
    }

    // Update enemies
    for (const e of this.enemies) {
      if (e.spawnDelay > 0) { e.spawnDelay -= dt; continue; }
      e.age += dt;
      if (e.hitFlash > 0) e.hitFlash -= 1; // 3-frame white flash
      if (e.contactCooldown > 0) e.contactCooldown -= dt;

      if (e.type === 'boss') {
        this.updateBoss(e, dt, step, player);
        continue;
      }

      e.y += e.speed * step;
      if (e.type === 'small') {
        e.x = e.baseX + Math.sin(e.age * 60 * e.sineFreq + e.phaseOffset) * e.sineAmp;
      } else if (e.type === 'baby') {
        e.x = e.baseX + Math.sin(e.age * 60 * 0.08 + e.phaseOffset) * (e.zigzag * 20);
      } else if (e.type === 'medium') {
        e.x = e.baseX + Math.sin(e.age * 60 * 0.02 + e.phaseOffset) * 12;
        e.inkTimer -= dt;
        if (e.inkTimer <= 0) {
          e.inkTimer = CONFIG.enemies.medium.inkInterval * (0.8 + Math.random() * 0.4);
          this.spawnInkBlob(
            e.x, e.y + e.size / 2 - 6,
            player.x, player.y,
            e.color,
            CONFIG.enemies.medium.inkSize,
            CONFIG.enemies.medium.inkSpeed * (1 + this.level * 0.05)
          );
        }
      }
      e.x = Math.max(e.size / 2, Math.min(w - e.size / 2, e.x));
      e.y = Math.max(-e.size, e.y);
    }

    // Remove enemies that escaped off the bottom (boss stays)
    this.enemies = this.enemies.filter(e => {
      if (e.type === 'boss') return true;
      return e.y < h + e.size + 20;
    });

    // Update ink blobs
    for (const b of this.inkBlobs) {
      b.x += b.vx * step;
      b.y += b.vy * step;
      b.life -= dt;
    }
    this.inkBlobs = this.inkBlobs.filter(b =>
      b.life > 0 && b.y < h + 30 && b.y > -30 && b.x > -30 && b.x < w + 30
    );

    // Level clear detection: waves done and no enemies left
    if (this.waveQueue.length === 0 && this.enemies.length === 0) {
      this.clearTimer += dt;
      if (this.clearTimer >= CONFIG.waves.levelClearDelayMs / 1000) {
        this.clearTimer = 0;
        this.game.advanceLevel();
      }
    } else {
      this.clearTimer = 0;
    }
  }

  drawBossTentacles(ctx, e) {
    if (!e.tentacleTips || e.tentacleTips.length === 0) return;
    const bottomY = e.y + e.size / 2 - 8;
    ctx.save();
    ctx.shadowColor = CONFIG.palette.purple;
    ctx.shadowBlur = 10;
    ctx.fillStyle = CONFIG.palette.purple;
    for (let i = 0; i < 8; i++) {
      const tip = e.tentacleTips[i];
      const baseX = e.x + (i - 3.5) * 12;
      const dx = tip.x - baseX;
      const dy = tip.y - bottomY;
      const len = Math.hypot(dx, dy) || 1;
      const nx = dx / len, ny = dy / len;
      const px = -ny, py = nx;
      const segs = 10;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const wave = Math.sin(e.age * 6 + i * 1.3 + s * 0.55) * 5 * (1 - t * 0.2);
        const cx = baseX + dx * t + px * wave;
        const cy = bottomY + dy * t + py * wave;
        const sz = 8;
        ctx.fillRect(cx - sz / 2, cy - sz / 2, sz, sz);
      }
      ctx.fillStyle = '#C084FC';
      ctx.fillRect(tip.x - 6, tip.y - 6, 12, 12);
      ctx.fillStyle = CONFIG.palette.purple;
    }
    ctx.restore();
  }

  draw(ctx) {
    // Ink blobs (pixelated 6x6 grid)
    for (const b of this.inkBlobs) {
      drawOctopusGrid(ctx, INK_BLOB_GRID, b.x, b.y, b.size, b.color, {
        glow: b.color,
        glowBlur: 8,
      });
    }

    // Octopus enemies (grid-based fillRect rendering)
    for (const e of this.enemies) {
      if (e.spawnDelay > 0) continue;
      if (e.type === 'boss') {
        this.drawBossTentacles(ctx, e);
        const g = OCTOPUS_GRIDS.boss;
        const variant = Math.floor(e.age * 5 + e.animOffset) % 2;
        drawOctopusGrid(ctx, g.rows, e.x, e.y, e.size, e.color, {
          flash: e.hitFlash > 0,
          bottomRow: variant === 1 ? g.bottomAlt : null,
          glow: CONFIG.palette.purple,
          glowBlur: 16,
        });
      } else {
        const g = OCTOPUS_GRIDS[e.type];
        const variant = Math.floor(e.age * 6 + e.animOffset) % 2;
        drawOctopusGrid(ctx, g.rows, e.x, e.y, e.size, e.color, {
          flash: e.hitFlash > 0,
          bottomRow: variant === 1 ? g.bottomAlt : null,
          glow: e.color,
          glowBlur: e.type === 'baby' ? 4 : 8,
        });
      }
    }
  }
}
