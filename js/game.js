/**
 * game.js — Main game loop, state machine (menu/playing/paused/gameover), collision detection,
 * damage numbers, screen shake/flash, unleash orchestration, chromatic aberration effect.
 * Responsibility: canvas setup (explicit width/height + imageSmoothingEnabled=false + resize),
 * input handling, bullet/enemy/ink/orb/contact circle-to-circle collisions, scoring/combo,
 * level advancement, and the full draw pipeline (particles.draw MUST be called every frame).
 */
class Game {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sceneCanvas = null;
    this.sceneCtx = null;
    this.state = 'menu';
    this.time = 0;
    this.lastTime = 0;
    this.mouseX = 0;
    this.mouseY = 0;
    this.firing = false;
    this.score = 0;
    this.level = 1;
    this.combo = 0;
    this.enemiesKilled = 0;
    this.bullets = [];
    this.pickups = [];
    this.damageNumbers = [];
    this.shake = 0;
    this.flash = 0;
    this.unleash = { active: false, timer: 0 };
    this.shield = { active: false, timer: 0 };
    this.yellowStreak = 0;
    this.audio = null;
    this.particles = null;
    this.background = null;
    this.enemies = null;
    this.player = null;
    this.ui = null;
  }

  init() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');

    // Explicit canvas dimensions + pixel-art smoothing off
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.ctx.imageSmoothingEnabled = false;

    // Mobile portrait adaptation flags (touch device + portrait + phone-width screen)
    this.touchUI = isTouchDevice();
    this.mobilePortrait = isMobilePortrait();

    // Offscreen scene canvas for chromatic aberration compositing
    this.sceneCanvas = document.createElement('canvas');
    this.sceneCtx = this.sceneCanvas.getContext('2d');
    this.sceneCanvas.width = this.canvas.width;
    this.sceneCanvas.height = this.canvas.height;
    this.sceneCtx.imageSmoothingEnabled = false;

    this.mouseX = this.canvas.width / 2;
    this.mouseY = this.canvas.height * CONFIG.player.startYOffset;

    this.audio = new AudioSys();
    this.particles = new ParticleSystem(CONFIG.maxParticles);
    this.background = new Background(this.canvas.width, this.canvas.height);
    this.enemies = new EnemyManager(this);
    this.player = new Player(this);
    this.ui = new UI(this);

    this.state = 'menu';
    this.score = 0;
    this.level = 1;
    this.combo = 0;
    this.enemiesKilled = 0;
    this.bullets = [];
    this.pickups = [];
    this.damageNumbers = [];
    this.shake = 0;
    this.flash = 0;
    this.unleash = { active: false, timer: 0 };
    this.shield = { active: false, timer: 0 };
    this.yellowStreak = 0;
    this.time = 0;
    this.lastTime = performance.now();

    // Resize listener updates canvas dimensions
    window.addEventListener('resize', () => this.resize());
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => this.resize());
    }
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 100));

    // Mouse tracking
    window.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    });

    // Left click: start / restart / continuous fire
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this.audio.init();
      if (this.state === 'menu' || this.state === 'gameover') {
        this.startGame();
        this.firing = true;
      } else if (this.state === 'playing') {
        this.firing = true;
      } else if (this.state === 'paused') {
        if (this.isPointInPauseButton(e.clientX, e.clientY)) {
          this.resumeGame();
          this.firing = false;
        }
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.firing = false;
    });

    // Touch controls for iPhone/iPad Safari: touchstart starts/fires, touchmove steers, touchend stops
    const touchPoint = (e) => {
      const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
      return t ? { x: t.clientX, y: t.clientY } : null;
    };
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      // Three fingers on screen during play -> pause; pause button appears
      if (this.state === 'playing' && e.touches.length >= 3) {
        this.pauseGame();
        return;
      }
      const pt = touchPoint(e);
      if (pt) { this.mouseX = pt.x; this.mouseY = pt.y; }
      this.audio.init();
      if (this.state === 'menu' || this.state === 'gameover') {
        this.startGame();
        this.firing = true;
      } else if (this.state === 'playing') {
        this.firing = true;
      } else if (this.state === 'paused') {
        if (pt && this.isPointInPauseButton(pt.x, pt.y)) {
          this.resumeGame();
          this.firing = false;
        }
      }
    }, { passive: false });
    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const pt = touchPoint(e);
      if (pt) { this.mouseX = pt.x; this.mouseY = pt.y; }
    }, { passive: false });
    this.canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      this.firing = false;
    }, { passive: false });
    this.canvas.addEventListener('touchcancel', () => { this.firing = false; });

    // ESC pauses / resumes
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (this.state === 'playing') {
        this.pauseGame();
      } else if (this.state === 'paused') {
        this.resumeGame();
      }
    });

    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  pauseGame() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.firing = false;
    document.body.classList.remove('playing');
  }

  resumeGame() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    document.body.classList.add('playing');
  }

  isPointInPauseButton(x, y) {
    const rect = this.ui.pauseButtonRect();
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx.imageSmoothingEnabled = false;
    this.sceneCanvas.width = w;
    this.sceneCanvas.height = h;
    this.sceneCtx.imageSmoothingEnabled = false;
    this.touchUI = isTouchDevice();
    this.mobilePortrait = isMobilePortrait();
    this.background.resize(w, h);
    this.player.x = Math.max(24, Math.min(w - 24, this.player.x));
    this.player.y = Math.max(40, Math.min(h - 150, this.player.y));
  }

  startGame() {
    this.state = 'playing';
    document.body.classList.add('playing');
    this.score = 0;
    this.level = 1;
    this.combo = 0;
    this.enemiesKilled = 0;
    this.bullets = [];
    this.pickups = [];
    this.damageNumbers = [];
    this.shake = 0;
    this.flash = 0;
    this.unleash = { active: false, timer: 0 };
    this.shield = { active: false, timer: 0 };
    this.yellowStreak = 0;
    this.time = 0;
    this.firing = false;
    this.audio.init();
    this.audio.unleashStop();
    this.audio.bossMusicStop();
    this.enemies.reset();
    this.enemies.beginLevel(1);
    this.player.reset();
  }

  gameOver() {
    this.state = 'gameover';
    document.body.classList.remove('playing');
    this.firing = false;
    this.unleash.active = false;
    this.unleash.timer = 0;
    this.shield.active = false;
    this.shield.timer = 0;
    this.yellowStreak = 0;
    this.audio.unleashStop();
    this.audio.bossMusicStop();
    this.shake = CONFIG.shake.gameover;
    this.particles.spawnExplosion(this.player.x, this.player.y, 60);
    this.audio.explosion(60);
  }

  advanceLevel() {
    this.level += 1;
    this.enemies.beginLevel(this.level);
    this.player.tier = Math.min(
      CONFIG.upgrades.maxTier,
      1 + Math.floor((this.level - 1) / CONFIG.upgrades.everyLevels)
    );
  }

  comboMultiplier() {
    return Math.min(3, 1 + this.combo * 0.1);
  }

  addShake(amount) {
    this.shake = Math.min(CONFIG.shake.max, this.shake + amount);
  }

  hitPlayer(amount) {
    if (this.state !== 'playing') return;
    this.player.health = Math.max(0, this.player.health - amount);
    this.flash = CONFIG.flash.playerHitAlpha;
    this.addShake(3); // halved from 6
    this.combo = 0;
    this.yellowStreak = 0; // consecutive yellow bonuses reset on damage
    this.audio.hit();
    if (this.player.health <= 0) this.gameOver();
  }

  spawnBullet(x, y, angle, speed, width, color, damage, homing, type) {
    this.bullets.push({
      x, y, angle, speed, width, color, damage,
      homing: !!homing,
      type: type || 'bullet',
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: CONFIG.bullets.life,
      dead: false,
    });
  }

  nearestEnemy(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const e of this.enemies.enemies) {
      if (e.spawnDelay > 0) continue;
      const dx = e.x - x, dy = e.y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  dropOrb(x, y) {
    this.pickups.push({
      x, y, baseX: x,
      vy: CONFIG.unleash.orbSpeed,
      size: CONFIG.unleash.orbSize,
      color: CONFIG.palette.gold,
      age: 0,
      phase: Math.random() * Math.PI * 2,
      sparkTimer: 0.3,
    });
  }

  collectOrb(p) {
    const idx = this.pickups.indexOf(p);
    if (idx !== -1) this.pickups.splice(idx, 1);
    this.unleash.active = true;
    this.unleash.timer = CONFIG.unleash.duration;
    this.audio.powerup();
    this.audio.unleashStart();
    this.particles.spawnPowerupSparkle(p.x, p.y);
    this.particles.spawnPowerupSparkle(p.x, p.y);

    // Three consecutive yellow bonuses -> blue protective shell for 5 seconds
    this.yellowStreak += 1;
    if (this.yellowStreak === CONFIG.shield.requiredBonuses) {
      this.activateShield();
    }
    // Five consecutive yellow bonuses -> full health restore
    if (this.yellowStreak >= CONFIG.shield.restoreBonuses) {
      this.yellowStreak = 0;
      this.restoreHealth();
    }
  }

  activateShield() {
    this.shield.active = true;
    this.shield.timer = CONFIG.shield.duration;
    this.audio.powerup();
    this.particles.spawnPowerupSparkle(this.player.x, this.player.y);
    this.particles.spawnPowerupSparkle(this.player.x, this.player.y);
  }

  restoreHealth() {
    this.player.health = CONFIG.player.maxHealth;
    this.audio.powerup();
    this.particles.spawnPowerupSparkle(this.player.x, this.player.y);
    this.particles.spawnPowerupSparkle(this.player.x, this.player.y);
  }

  /** Current shield radius: shrinks like the green unleash ring, slightly smaller. */
  shieldRadius() {
    const frac = Math.max(0, Math.min(1, this.shield.timer / CONFIG.shield.duration));
    return CONFIG.shield.ringRadiusEnd + (CONFIG.shield.ringRadiusStart - CONFIG.shield.ringRadiusEnd) * frac;
  }

  killEnemy(enemy) {
    const idx = this.enemies.enemies.indexOf(enemy);
    if (idx === -1) return;
    this.enemies.enemies.splice(idx, 1);

    const size = enemy.size;
    this.particles.spawnExplosion(enemy.x, enemy.y, size);
    this.particles.spawnInkSplatter(enemy.x, enemy.y, enemy.color, size);
    this.addShake(CONFIG.shake.base + size * CONFIG.shake.perSize);
    this.audio.explosion(size);

    const mult = this.comboMultiplier() * (this.unleash.active ? CONFIG.unleash.multiplier : 1);
    this.score += enemy.score * mult;
    this.combo = Math.min(CONFIG.ui.comboMax, this.combo + 1);
    this.enemiesKilled += 1;

    if (enemy.type === 'medium') {
      // Medium octopus splits into 2 baby octopi on death
      this.enemies.spawnBaby(enemy.x, enemy.y, -14);
      this.enemies.spawnBaby(enemy.x, enemy.y, 14);
      this.dropOrb(enemy.x, enemy.y);
    } else if (enemy.type === 'boss') {
      this.enemies.boss = null;
      this.audio.bossMusicStop();
      this.dropOrb(enemy.x, enemy.y);
    }
  }

  /** Unleash chain reaction: explosion damages nearby enemies recursively (depth-limited). */
  chainExplode(source, depth, visited) {
    if (source.hp > 0) {
      this.particles.spawnExplosion(source.x, source.y, source.size);
      this.addShake(CONFIG.shake.base + source.size * CONFIG.shake.perSize);
      this.audio.explosion(source.size);
    }
    if (depth <= 0) return;
    const chainRadius = this.mobilePortrait ? CONFIG.mobile.unleashChainRadius : CONFIG.unleash.chainRadius;
    const chainDamage = this.mobilePortrait ? CONFIG.mobile.unleashChainDamage : CONFIG.unleash.chainDamage;
    const list = this.enemies.enemies.slice();
    for (const n of list) {
      if (n === source || visited.has(n)) continue;
      const dx = n.x - source.x, dy = n.y - source.y;
      const rad = chainRadius + n.size / 2;
      if (dx * dx + dy * dy < rad * rad) {
        visited.add(n);
        n.hp -= chainDamage;
        n.hitFlash = CONFIG.enemies.hitFlashFrames;
        this.particles.spawnSparks(n.x, n.y, 4);
        if (n.hp <= 0) {
          this.killEnemy(n);
          this.chainExplode(n, depth - 1, visited);
        }
      }
    }
  }

  updateBullets(dt, step) {
    const w = this.canvas.width;
    const h = this.canvas.height;
    for (const b of this.bullets) {
      if (b.dead) continue;
      if (b.homing) {
        const target = this.nearestEnemy(b.x, b.y);
        if (target) {
          const desired = Math.atan2(target.y - b.y, target.x - b.x);
          let diff = desired - b.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const maxTurn = CONFIG.bullets.homingTurn * step;
          const turn = Math.max(-maxTurn, Math.min(maxTurn, diff));
          b.angle += turn;
          b.vx = Math.cos(b.angle) * b.speed;
          b.vy = Math.sin(b.angle) * b.speed;
        }
      }
      b.x += b.vx * step;
      b.y += b.vy * step;
      b.life -= dt;
      // Bullet trail particle spawned in the bullet update loop, matching bullet color
      this.particles.spawnBulletTrail(b.x, b.y, b.color);
    }
    this.bullets = this.bullets.filter(b =>
      !b.dead && b.life > 0 &&
      b.y > -40 && b.y < h + 40 &&
      b.x > -40 && b.x < w + 40
    );
  }

  collideBullets() {
    for (const b of this.bullets) {
      if (b.dead) continue;
      for (const e of this.enemies.enemies) {
        if (e.spawnDelay > 0) continue;
        // Circle-to-circle distance check (never bounding-box point-in-rect)
        const dx = b.x - e.x, dy = b.y - e.y;
        const r1 = b.width;       // bullet collision radius = bullet width
        const r2 = e.size / 2;    // enemy collision radius = enemy size / 2
        const rr = r1 + r2;
        if (dx * dx + dy * dy < rr * rr) {
          b.dead = true;
          e.hp -= b.damage;
          e.hitFlash = CONFIG.enemies.hitFlashFrames; // 3-frame white flash

          // 3-5 spark particles at impact point
          this.particles.spawnSparks(b.x, b.y, 3 + Math.floor(Math.random() * 3));

          // Floating damage number: rises 60px over 1 second, yellow
          this.damageNumbers.push({
            x: b.x, y: b.y,
            text: '-' + b.damage,
            life: 1.0, maxLife: 1.0,
            vy: -60,
          });

          // Hit sound (short noise burst)
          this.audio.hit();

          // Unleash chain reaction explosions on everything touched
          if (this.unleash.active) {
            const chainDepth = this.mobilePortrait ? CONFIG.mobile.unleashChainDepth : CONFIG.unleash.chainDepth;
            this.chainExplode(e, chainDepth, new Set([e]));
          }

          if (e.hp <= 0) this.killEnemy(e);
          break;
        }
      }
    }
  }

  updatePlaying(dt, step) {
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Unleash countdown
    if (this.unleash.active) {
      this.unleash.timer -= dt;
      if (this.unleash.timer <= 0) {
        this.unleash.active = false;
        this.unleash.timer = 0;
        this.audio.unleashStop();
      }
    }

    // Shield countdown (5 seconds, blue ring shrinks like green ring)
    if (this.shield.active) {
      this.shield.timer -= dt;
      if (this.shield.timer <= 0) {
        this.shield.active = false;
        this.shield.timer = 0;
      }
    }

    this.player.update(dt, this.mouseX, this.mouseY, this.firing);
    this.enemies.update(dt);
    this.updateBullets(dt, step);
    this.collideBullets();

    // Ink blobs vs shield / player (circle-to-circle)
    const shieldActive = this.shield.active;
    const shieldRad = shieldActive ? this.shieldRadius() : 0;
    for (const b of this.enemies.inkBlobs) {
      const dx = b.x - this.player.x, dy = b.y - this.player.y;
      if (shieldActive) {
        const sr = shieldRad + b.size / 2;
        if (dx * dx + dy * dy < sr * sr) {
          // Enemy bullet is blocked/destroyed by shield
          b.life = 0;
          this.particles.spawnSparks(b.x, b.y, CONFIG.shield.impactSparks);
          this.addShake(1); // halved from 2
          this.audio.hit();
          continue;
        }
      }
      const r1 = CONFIG.player.shipRadius;
      const r2 = b.size / 2;
      const rr = r1 + r2;
      if (dx * dx + dy * dy < rr * rr) {
        this.hitPlayer(CONFIG.player.inkDamage);
        b.life = 0;
      }
    }
    this.enemies.inkBlobs = this.enemies.inkBlobs.filter(b => b.life > 0);

    // Shield breaks enemies that touch it; otherwise player-enemy contact damage
    for (const e of this.enemies.enemies.slice()) {
      if (e.spawnDelay > 0) continue;
      const dx = e.x - this.player.x, dy = e.y - this.player.y;
      if (shieldActive) {
        const sr = shieldRad + e.size / 2;
        if (dx * dx + dy * dy < sr * sr) {
          // Shielded ship is not damaged; enemy hp decreases instead
          if (e.contactCooldown <= 0) {
            e.hp -= CONFIG.shield.collisionDamage;
            e.hitFlash = CONFIG.enemies.hitFlashFrames;
            e.contactCooldown = CONFIG.shield.collisionCooldown;
            this.particles.spawnSparks(e.x, e.y, CONFIG.shield.impactSparks + 1);
            this.damageNumbers.push({
              x: e.x, y: e.y,
              text: '-' + CONFIG.shield.collisionDamage,
              life: 1.0, maxLife: 1.0,
              vy: -60,
            });
            this.audio.hit();
            if (e.hp <= 0) this.killEnemy(e);
          }
          continue;
        }
      }
      const r1 = CONFIG.player.shipRadius + CONFIG.player.contactBuffer;
      const r2 = e.size / 2;
      const rr = r1 + r2;
      if (dx * dx + dy * dy < rr * rr && e.contactCooldown <= 0) {
        this.hitPlayer(CONFIG.player.contactDamage);
        e.contactCooldown = CONFIG.enemies.contactCooldown;
      }
    }

    // Boss tentacle tips: shield blocks them, otherwise damage
    const boss = this.enemies.boss;
    if (boss && boss.tentacleTips) {
      for (const tip of boss.tentacleTips) {
        const dx = tip.x - this.player.x, dy = tip.y - this.player.y;
        if (shieldActive) {
          const sr = shieldRad + 10;
          if (dx * dx + dy * dy < sr * sr) {
            // Shield blocks tentacle tip; boss hp decreases instead
            if (boss.tentacleCooldown <= 0) {
              boss.hp -= CONFIG.shield.collisionDamage;
              boss.hitFlash = CONFIG.enemies.hitFlashFrames;
              boss.tentacleCooldown = CONFIG.shield.collisionCooldown;
              this.particles.spawnSparks(tip.x, tip.y, CONFIG.shield.impactSparks);
              this.damageNumbers.push({
                x: tip.x, y: tip.y,
                text: '-' + CONFIG.shield.collisionDamage,
                life: 1.0, maxLife: 1.0,
                vy: -60,
              });
              this.audio.hit();
              if (boss.hp <= 0) { this.killEnemy(boss); break; }
            }
            continue;
          }
        }
        const r1 = CONFIG.player.shipRadius;
        const r2 = 10;
        const rr = r1 + r2;
        if (dx * dx + dy * dy < rr * rr && boss.tentacleCooldown <= 0) {
          this.hitPlayer(CONFIG.player.tentacleDamage);
          boss.tentacleCooldown = 0.8;
        }
      }
    }

    // Orb pickups: drift downward, sparkle, collect with circle collision
    for (const p of this.pickups) {
      p.age += dt;
      p.y += p.vy * step;
      p.x = p.baseX + Math.sin(p.age * 2 + p.phase) * 10;
      p.sparkTimer -= dt;
      if (p.sparkTimer <= 0) {
        p.sparkTimer = 0.35;
        this.particles.spawnPowerupSparkle(p.x, p.y);
      }
    }
    const missed = this.pickups.some(p => p.y >= h + p.size);
    if (missed) this.yellowStreak = 0; // missed yellow bonus breaks consecutive streak
    this.pickups = this.pickups.filter(p => p.y < h + p.size);
    for (const p of this.pickups) {
      const dx = p.x - this.player.x, dy = p.y - this.player.y;
      const r1 = CONFIG.player.shipRadius;
      const r2 = p.size / 2;
      const rr = r1 + r2;
      if (dx * dx + dy * dy < rr * rr) {
        this.collectOrb(p);
      }
    }
  }

  updateDamageNumbers(dt) {
    for (const d of this.damageNumbers) {
      d.y += d.vy * dt;
      d.life -= dt;
    }
    this.damageNumbers = this.damageNumbers.filter(d => d.life > 0);
  }

  updateShakeFlash(dt) {
    const step = dt * 60;
    if (this.shake > 0) this.shake *= Math.pow(CONFIG.shake.decay, step);
    if (this.shake < 0.1) this.shake = 0;
    if (this.flash > 0) this.flash *= Math.pow(CONFIG.flash.decay, step);
    if (this.flash < 0.01) this.flash = 0;
  }

  update(dt) {
    const step = dt * 60;
    if (this.state === 'paused') {
      this.updateShakeFlash(dt);
      return;
    }
    this.background.update(dt, this.mouseX, this.mouseY);
    this.particles.update(dt);
    this.updateDamageNumbers(dt);
    this.updateShakeFlash(dt);
    if (this.state === 'playing') {
      this.updatePlaying(dt, step);
    }
  }

  drawBullets(ctx) {
    for (const b of this.bullets) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.shadowColor = b.color;
      ctx.shadowBlur = b.type === 'beam' ? 18 : (b.type === 'missile' ? 12 : 8);
      ctx.fillStyle = b.color;
      const wv = b.width;
      ctx.fillRect(-wv / 2, -wv * 1.6, wv, wv * 3.2);
      if (b.type === 'beam') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-wv * 0.25, -wv * 1.6, wv * 0.5, wv * 3.2);
      }
      ctx.restore();
    }
  }

  drawPickups(ctx) {
    for (const p of this.pickups) {
      const pulse = 0.85 + 0.15 * Math.sin(p.age * 6);
      const r = p.size * pulse;
      ctx.save();
      ctx.shadowColor = CONFIG.palette.gold;
      ctx.shadowBlur = 18;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.35, 'rgba(255,209,102,0.85)');
      g.addColorStop(1, 'rgba(255,209,102,0.05)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawDamageNumbers(ctx) {
    ctx.save();
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const d of this.damageNumbers) {
      ctx.globalAlpha = Math.max(0, d.life / d.maxLife);
      ctx.fillStyle = CONFIG.palette.gold;
      ctx.shadowColor = CONFIG.palette.gold;
      ctx.shadowBlur = 6;
      ctx.fillText(d.text, d.x, d.y);
    }
    ctx.restore();
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const sceneCtx = this.sceneCtx;

    // Background mouse-reactive parallax fields
    this.background._mouseX = this.mouseX;
    this.background._mouseY = this.mouseY;

    // Render world into offscreen scene canvas
    sceneCtx.clearRect(0, 0, w, h);
    this.background.draw(sceneCtx);
    this.enemies.draw(sceneCtx);
    this.drawBullets(sceneCtx);
    this.drawPickups(sceneCtx);
    if (this.state === 'playing' || this.state === 'paused') {
      this.player.render(sceneCtx);
    }
    // MUST be called in the main draw loop — otherwise no particles render
    this.particles.draw(sceneCtx);
    this.drawDamageNumbers(sceneCtx);

    // Composite onto main canvas with screen shake
    ctx.fillStyle = CONFIG.background;
    ctx.fillRect(0, 0, w, h);
    const sx = this.shake > 0 ? (Math.random() * 2 - 1) * this.shake : 0;
    const sy = this.shake > 0 ? (Math.random() * 2 - 1) * this.shake : 0;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.drawImage(this.sceneCanvas, 0, 0);

    // Subtle chromatic aberration screen effect during unleash
    if (this.unleash.active && this.state === 'playing') {
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.14;
      ctx.drawImage(this.sceneCanvas, 3, 0);
      ctx.drawImage(this.sceneCanvas, -3, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();

    // UI overlays (drawn without world shake)
    if (this.state === 'menu') {
      this.ui.drawStartScreen(ctx, this.time);
    } else if (this.state === 'playing') {
      this.ui.drawHUD(ctx);
      this.ui.drawBossBar(ctx);
      this.ui.drawHealthBar(ctx);
      this.ui.drawUnleashMeter(ctx);
    } else if (this.state === 'paused') {
      this.ui.drawHUD(ctx);
      this.ui.drawHealthBar(ctx);
      this.ui.drawPause(ctx);
    } else if (this.state === 'gameover') {
      ctx.save();
      ctx.translate(sx * 0.5, sy * 0.5);
      this.ui.drawGameOver(ctx);
      ctx.restore();
    }

    // Screen flash overlay on player hit
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${this.flash})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.time += dt;
    this.update(dt);
    this.draw();
    requestAnimationFrame(this.loop);
  }
}

window.addEventListener('load', () => {
  const game = new Game();
  game.init();
  window.GAME = game;
});
