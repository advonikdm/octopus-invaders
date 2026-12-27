/**
 * particles.js — Full particle system for OCTOPUS INVADERS.
 * Responsibility: explosions (green core + rainbow dust), ink splatter, engine trails,
 * bullet trails, hit sparks, dust clouds, powerup sparkles. particles.draw(ctx) must be
 * called from the main draw loop.
 */
class ParticleSystem {
  constructor(max) {
    this.particles = [];
    this.max = max || CONFIG.maxParticles;
  }

  spawn(p) {
    if (this.particles.length >= this.max) this.particles.shift();
    p.maxLife = p.life;
    this.particles.push(p);
  }

  /** Orange-yellow thruster exhaust behind the ship (called every frame in player.update). */
  spawnEngineTrail(x, y) {
    const colors = CONFIG.palette.engine;
    const color = colors[Math.floor(Math.random() * colors.length)];
    this.spawn({
      x, y,
      vx: (Math.random() - 0.5) * 0.6,
      vy: 1.2 + Math.random() * 1.8,
      life: CONFIG.particles.engineTrailLife * (0.7 + Math.random() * 0.5),
      size: 2 + Math.random() * 2,
      color, kind: 'trail', glow: 4,
    });
  }

  /** Tiny trail particle matching bullet color (called in game.js bullet update loop). */
  spawnBulletTrail(x, y, color) {
    this.spawn({
      x, y,
      vx: (Math.random() - 0.5) * 0.2,
      vy: (Math.random() - 0.5) * 0.2,
      life: CONFIG.particles.bulletTrailLife,
      size: 2,
      color, kind: 'trail', glow: 3,
    });
  }

  /** White/yellow sparks at the impact point (3–5 short-lived particles). */
  spawnSparks(x, y, count) {
    const n = count || 4;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 3.0;
      this.spawn({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: CONFIG.particles.sparkLife * (0.6 + Math.random() * 0.5),
        size: 2 + Math.random() * 1.5,
        color: Math.random() < 0.5 ? CONFIG.palette.white : CONFIG.palette.gold,
        kind: 'spark', glow: 6,
      });
    }
  }

  /** Ink splatter on enemy death; color matches the enemy type. */
  spawnInkSplatter(x, y, color, size) {
    const n = 10 + Math.floor(size / 6);
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.0 + Math.random() * 4.0;
      this.spawn({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: CONFIG.particles.inkLife * (0.6 + Math.random() * 0.6),
        size: Math.min(9, 3 + Math.random() * (size / 12)),
        color, kind: 'ink', gravity: 0.15, drag: 0.96,
      });
    }
  }

  /** Soft dust cloud particles. */
  spawnDustCloud(x, y, color, count) {
    const n = count || 6;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.5 + Math.random() * 1.2;
      this.spawn({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: CONFIG.particles.dustLife * (0.7 + Math.random() * 0.5),
        size: 6 + Math.random() * 8,
        color, kind: 'dust', drag: 0.94,
      });
    }
  }

  /** Explosion: green core burst + rainbow dust particles that scatter and fade. */
  spawnExplosion(x, y, size) {
    // Green core burst
    const coreCount = 6 + Math.floor(size / 12);
    for (let i = 0; i < coreCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.0 + Math.random() * 2.5;
      this.spawn({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: CONFIG.particles.explosionLife * 0.6,
        size: 4 + Math.random() * (size / 12),
        color: CONFIG.palette.green,
        kind: 'core', glow: 12,
      });
    }
    // Rainbow dust scatter
    const dustCount = 14 + Math.floor(size / 4);
    for (let i = 0; i < dustCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 5.0;
      const color = CONFIG.palette.rainbow[Math.floor(Math.random() * CONFIG.palette.rainbow.length)];
      this.spawn({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: CONFIG.particles.explosionLife * (0.6 + Math.random() * 0.6),
        size: 2 + Math.random() * 4,
        color, kind: 'dust', drag: 0.95, gravity: 0.1,
      });
    }
    // Dust clouds
    this.spawnDustCloud(x, y, CONFIG.palette.rainbow[Math.floor(Math.random() * CONFIG.palette.rainbow.length)], 6 + Math.floor(size / 10));
  }

  /** Golden/white sparkles around a powerup orb. */
  spawnPowerupSparkle(x, y) {
    for (let i = 0; i < 8; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.0 + Math.random() * 2.5;
      this.spawn({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: CONFIG.particles.sparkleLife * (0.7 + Math.random() * 0.5),
        size: 2 + Math.random() * 2,
        color: Math.random() < 0.5 ? CONFIG.palette.gold : CONFIG.palette.white,
        kind: 'sparkle', glow: 10,
      });
    }
  }

  update(dt) {
    const step = dt * 60;
    for (const p of this.particles) {
      p.x += p.vx * step;
      p.y += p.vy * step;
      if (p.gravity) p.vy += p.gravity * step;
      if (p.drag) {
        const d = Math.pow(p.drag, step);
        p.vx *= d;
        p.vy *= d;
      }
      p.life -= dt;
    }
    this.particles = this.particles.filter(p => p.life > 0);
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.glow;
      }
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.restore();
  }
}
