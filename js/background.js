/**
 * background.js — 4-layer vertical parallax background for OCTOPUS INVADERS.
 * Responsibility: stars (slow dots), nebula clouds (transparent blobs), planets with depth
 * variation (far=dim+small, near=bright+large), and occasional diagonal comet streaks.
 * Everything scrolls DOWNWARD (positive y); parallax offsets react to mouse for depth feel.
 */
function hexToRgba(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

class Background {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.stars = [];
    this.nebulae = [];
    this.planets = [];
    this.comets = [];
    this.cometTimer = 0;
    this._init();
  }

  _init() {
    const cfg = CONFIG.background;
    const w = this.w, h = this.h;

    // Layer 1 — stars
    const starColors = ['#FFFFFF', '#4ECDC4', '#FF4FA3', '#A855F7', '#FFD166'];
    for (let i = 0; i < cfg.stars.count; i++) {
      this.stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: 1 + Math.random() * 2,
        speed: cfg.stars.speedMin + Math.random() * (cfg.stars.speedMax - cfg.stars.speedMin),
        color: starColors[Math.floor(Math.random() * starColors.length)],
        alpha: 0.45 + Math.random() * 0.55,
      });
    }

    // Layer 2 — nebula clouds
    const nebColors = ['#A855F7', '#3A86FF', '#FF4FA3', '#4ECDC4'];
    for (let i = 0; i < cfg.nebula.count; i++) {
      const radius = 80 + Math.random() * 90;
      const blobs = [];
      const nBlobs = 4 + Math.floor(Math.random() * 3);
      for (let b = 0; b < nBlobs; b++) {
        blobs.push({
          dx: (Math.random() - 0.5) * radius * 1.4,
          dy: (Math.random() - 0.5) * radius * 1.4,
          r: radius * (0.35 + Math.random() * 0.45),
        });
      }
      this.nebulae.push({
        x: Math.random() * w,
        y: Math.random() * h,
        radius,
        speed: cfg.nebula.speedMin + Math.random() * (cfg.nebula.speedMax - cfg.nebula.speedMin),
        color: nebColors[Math.floor(Math.random() * nebColors.length)],
        alpha: 0.12 + Math.random() * 0.10,
        blobs,
      });
    }

    // Layer 3 — planets: far (dim, small, slow) and near (bright, large, faster)
    const farColors = ['#3A86FF', '#A855F7', '#4ECDC4', '#FF4FA3'];
    const nearColors = ['#3A86FF', '#FF4FA3', '#A855F7', '#FFD166', '#4ECDC4'];
    for (let i = 0; i < cfg.planets.farCount; i++) {
      this.planets.push({
        type: 'far',
        x: Math.random() * w,
        y: Math.random() * h,
        size: cfg.planets.farSizeMin + Math.random() * (cfg.planets.farSizeMax - cfg.planets.farSizeMin),
        speed: cfg.planets.farSpeedMin + Math.random() * (cfg.planets.farSpeedMax - cfg.planets.farSpeedMin),
        opacity: cfg.planets.farOpacity,
        color: farColors[Math.floor(Math.random() * farColors.length)],
        ring: false,
      });
    }
    for (let i = 0; i < cfg.planets.nearCount; i++) {
      this.planets.push({
        type: 'near',
        x: Math.random() * w,
        y: Math.random() * h,
        size: cfg.planets.nearSizeMin + Math.random() * (cfg.planets.nearSizeMax - cfg.planets.nearSizeMin),
        speed: cfg.planets.nearSpeedMin + Math.random() * (cfg.planets.nearSpeedMax - cfg.planets.nearSpeedMin),
        opacity: cfg.planets.nearOpacity,
        color: nearColors[Math.floor(Math.random() * nearColors.length)],
        ring: Math.random() < 0.6,
      });
    }
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
    for (const s of this.stars) { s.x %= w; s.y %= h; }
    for (const n of this.nebulae) { n.x %= w; n.y %= h; }
    for (const p of this.planets) { p.x %= w; p.y %= h; }
    this.comets = [];
  }

  update(dt, mouseX, mouseY) {
    const step = dt * 60;

    // Stars drift down slowly, wrap when off bottom
    for (const s of this.stars) {
      s.y += s.speed * step;
      if (s.y > this.h) s.y -= this.h;
    }

    // Nebula clouds drift down
    for (const n of this.nebulae) {
      n.y += n.speed * step;
      if (n.y > this.h + n.radius) n.y -= (this.h + n.radius * 2);
    }

    // Planets drift down (far slow, near faster)
    for (const p of this.planets) {
      p.y += p.speed * step;
      if (p.y > this.h + p.size) p.y -= (this.h + p.size * 2);
    }

    // Occasional comets streak diagonally downward
    this.cometTimer += dt;
    if (this.cometTimer >= CONFIG.background.comets.spawnEvery) {
      this.cometTimer -= CONFIG.background.comets.spawnEvery;
      const ccfg = CONFIG.background.comets;
      const dir = Math.random() < 0.5 ? -1 : 1;
      const colors = ['#FFFFFF', '#4ECDC4', '#FFD166'];
      this.comets.push({
        x: Math.random() * this.w,
        y: -20 - Math.random() * 30,
        vx: dir * (1.2 + Math.random() * 2.4),
        vy: ccfg.speedMin + Math.random() * (ccfg.speedMax - ccfg.speedMin),
        streakLen: ccfg.streakLen,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    for (const c of this.comets) {
      c.x += c.vx * step;
      c.y += c.vy * step;
    }
    this.comets = this.comets.filter(c =>
      c.y < this.h + c.streakLen && c.x > -c.streakLen && c.x < this.w + c.streakLen
    );
  }

  draw(ctx) {
    const w = this.w, h = this.h;
    ctx.fillStyle = CONFIG.background;
    ctx.fillRect(0, 0, w, h);

    // Mouse-reactive depth offsets (no sideways scrolling — just parallax shift)
    const mx = Math.max(-1, Math.min(1, (this._mouseX || w / 2) - w / 2) / (w / 2));
    const my = Math.max(-1, Math.min(1, (this._mouseY || h / 2) - h / 2) / (h / 2));
    const cfg = CONFIG.background;

    // Layer 1 — stars
    ctx.save();
    ctx.translate(mx * cfg.stars.depth * 40, my * cfg.stars.depth * 20);
    for (const s of this.stars) {
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
    ctx.restore();

    // Layer 2 — nebula clouds (transparent radial blobs)
    ctx.save();
    ctx.translate(mx * cfg.nebula.depth * 40, my * cfg.nebula.depth * 20);
    for (const n of this.nebulae) {
      for (const b of n.blobs) {
        const cx = n.x + b.dx;
        const cy = n.y + b.dy;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, b.r);
        g.addColorStop(0, hexToRgba(n.color, n.alpha * 0.55));
        g.addColorStop(0.55, hexToRgba(n.color, n.alpha * 0.30));
        g.addColorStop(1, hexToRgba(n.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Layer 3 — planets with depth variation
    ctx.save();
    ctx.translate(mx * cfg.planets.depth * 40, my * cfg.planets.depth * 20);
    for (const p of this.planets) {
      const r = p.size / 2;
      ctx.globalAlpha = p.opacity;
      ctx.save();
      if (p.type === 'near') {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
      }
      const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
      g.addColorStop(0, hexToRgba('#FFFFFF', 0.35));
      g.addColorStop(0.45, hexToRgba(p.color, 0.9));
      g.addColorStop(1, hexToRgba(p.color, 1));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      if (p.ring) {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = hexToRgba(p.color, 0.55);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 1.35, r * 0.32, 0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    // Layer 4 — comets streaking diagonally downward
    ctx.save();
    ctx.translate(mx * cfg.comets.depth * 40, my * cfg.comets.depth * 20);
    for (const c of this.comets) {
      const len = Math.hypot(c.vx, c.vy) || 1;
      const nx = c.vx / len, ny = c.vy / len;
      const tailX = c.x - nx * c.streakLen;
      const tailY = c.y - ny * c.streakLen;
      const g = ctx.createLinearGradient(tailX, tailY, c.x, c.y);
      g.addColorStop(0, hexToRgba(c.color, 0));
      g.addColorStop(1, hexToRgba(c.color, 0.9));
      ctx.strokeStyle = g;
      ctx.lineWidth = 3;
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x - 2, c.y - 2, 4, 4);
    }
    ctx.restore();
  }
}
