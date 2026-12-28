/**
 * ui.js — HUD and screen overlays for OCTOPUS INVADERS.
 * Responsibility: HUD (20px monospace, y=40 baseline: SCORE left, LEVEL center, COMBO right),
 * health bar bottom center, unleash meter, boss multi-phase health bar, start screen with
 * pulsing title + 4 pixel-art octopus previews, pause overlay, game over screen.
 */
class UI {
  constructor(game) {
    this.game = game;
  }

  drawHUD(ctx) {
    const ui = CONFIG.ui;
    const w = this.game.canvas.width;
    const font = this.game.mobilePortrait ? CONFIG.mobile.hudFont : ui.font;
    ctx.save();
    ctx.font = font;
    ctx.textBaseline = 'alphabetic';
    ctx.shadowBlur = 6;

    // SCORE — top left, x=20, y=40
    ctx.textAlign = 'left';
    ctx.fillStyle = CONFIG.palette.cyan;
    ctx.shadowColor = CONFIG.palette.cyan;
    ctx.fillText('SCORE ' + Math.floor(this.game.score), ui.padding, ui.hudY);

    // LEVEL — top center, y=40
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.palette.gold;
    ctx.shadowColor = CONFIG.palette.gold;
    ctx.fillText('LEVEL ' + this.game.level, w / 2, ui.hudY);

    // COMBO — top right, right edge minus padding, y=40
    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.palette.pink;
    ctx.shadowColor = CONFIG.palette.pink;
    ctx.fillText('COMBO x' + this.game.comboMultiplier().toFixed(1), w - ui.padding, ui.hudY);

    ctx.restore();
  }

  drawHealthBar(ctx) {
    const ui = CONFIG.ui;
    const w = this.game.canvas.width;
    const h = this.game.canvas.height;
    const barW = Math.min(ui.healthBarWidth, w - 60);
    const barH = ui.healthBarHeight;
    const x = w / 2 - barW / 2;
    const y = h - ui.healthBarBottomOffset - barH;
    const frac = Math.max(0, Math.min(1, this.game.player.health / CONFIG.player.maxHealth));

    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x - 2, y - 2, barW + 4, barH + 4);
    ctx.fillStyle = frac > 0.5 ? CONFIG.palette.green : frac > 0.25 ? CONFIG.palette.gold : CONFIG.palette.pink;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 8;
    ctx.fillRect(x, y, barW * frac, barH);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = hexToRgba(CONFIG.palette.cyan, 0.6);
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 2, y - 2, barW + 4, barH + 4);

    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = CONFIG.palette.cyan;
    ctx.fillText('HEALTH', w / 2, y - 8);
    ctx.restore();
  }

  drawUnleashMeter(ctx) {
    if (!this.game.unleash.active) return;
    const ui = CONFIG.ui;
    const w = this.game.canvas.width;
    const h = this.game.canvas.height;
    const barW = Math.min(ui.healthBarWidth, w - 60);
    const barH = ui.unleashBarHeight;
    const healthY = h - ui.healthBarBottomOffset - ui.healthBarHeight;
    const y = healthY - 24;
    const x = w / 2 - barW / 2;
    const frac = Math.max(0, Math.min(1, this.game.unleash.timer / CONFIG.unleash.duration));

    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x - 2, y - 2, barW + 4, barH + 4);
    ctx.fillStyle = CONFIG.palette.green;
    ctx.shadowColor = CONFIG.palette.green;
    ctx.shadowBlur = 8;
    ctx.fillRect(x, y, barW * frac, barH);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = hexToRgba(CONFIG.palette.green, 0.7);
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 2, y - 2, barW + 4, barH + 4);

    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = CONFIG.palette.green;
    ctx.fillText('UNLEASH x' + CONFIG.unleash.multiplier, w / 2, y - 6);
    ctx.restore();
  }

  drawBossBar(ctx) {
    const boss = this.game.enemies.boss;
    if (!boss || boss.hp <= 0) return;
    const cfg = CONFIG.boss;
    const w = this.game.canvas.width;
    const barW = Math.min(cfg.barWidth, w - 40);
    const barH = cfg.barHeight;
    const x = w / 2 - barW / 2;
    const y = cfg.barY;
    const frac = Math.max(0, Math.min(1, boss.hp / boss.maxHp));

    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x - 2, y - 2, barW + 4, barH + 4);
    ctx.fillStyle = CONFIG.palette.purple;
    ctx.shadowColor = CONFIG.palette.purple;
    ctx.shadowBlur = 10;
    ctx.fillRect(x, y, barW * frac, barH);
    ctx.shadowBlur = 0;

    // Multi-phase markers at hp fraction thresholds
    ctx.fillStyle = CONFIG.palette.gold;
    for (const th of cfg.phaseThresholds) {
      const mx = x + barW * th;
      ctx.fillRect(mx - 1, y, 2, barH);
    }
    ctx.strokeStyle = hexToRgba(CONFIG.palette.purple, 0.7);
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 2, y - 2, barW + 4, barH + 4);

    ctx.font = '16px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = CONFIG.palette.purple;
    ctx.fillText('BOSS PHASE ' + boss.bossPhase, w / 2, y - 12);
    ctx.restore();
  }

  drawStartScreen(ctx, time) {
    const w = this.game.canvas.width;
    const h = this.game.canvas.height;
    const ui = CONFIG.ui;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    // Pulsing glow title (font shrinks on narrow portrait screens so it fits)
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
    const titleSize = Math.max(20, Math.min(56, Math.floor((w - 40) / (16 * 0.6))));
    ctx.font = 'bold ' + titleSize + 'px monospace';
    ctx.fillStyle = CONFIG.palette.cyan;
    ctx.shadowColor = CONFIG.palette.cyan;
    ctx.shadowBlur = 14 + pulse * 18;
    ctx.fillText('OCTOPUS INVADERS', w / 2, h * 0.24);

    // All 4 octopus types as pixel-art previews (scaled down on portrait phones)
    const previewY = h * 0.48;
    const previewScale = this.game.mobilePortrait ? CONFIG.mobile.previewScale : 1;
    const previews = [
      { type: 'small', size: 56 * previewScale, fx: 0.24, color: CONFIG.enemies.small.color },
      { type: 'medium', size: 76 * previewScale, fx: 0.44, color: CONFIG.enemies.medium.color },
      { type: 'baby', size: 40 * previewScale, fx: 0.62, color: CONFIG.enemies.baby.color },
      { type: 'boss', size: 110 * previewScale, fx: 0.80, color: CONFIG.enemies.boss.color },
    ];
    const variant = Math.floor(time * 4) % 2;
    for (const p of previews) {
      const g = OCTOPUS_GRIDS[p.type];
      const px = w * p.fx;
      drawOctopusGrid(ctx, g.rows, px, previewY, p.size, p.color, {
        bottomRow: variant === 1 ? g.bottomAlt : null,
        glow: p.color,
        glowBlur: 10,
      });
      ctx.shadowBlur = 6;
      ctx.shadowColor = p.color;
      ctx.font = '16px monospace';
      ctx.fillStyle = p.color;
      ctx.fillText(p.type.toUpperCase(), px, previewY + p.size / 2 + 20);
    }

    // CLICK TO START pulsing
    const alpha = 0.55 + 0.45 * Math.sin(time * 3);
    ctx.font = '24px monospace';
    ctx.fillStyle = CONFIG.palette.gold;
    ctx.shadowColor = CONFIG.palette.gold;
    ctx.shadowBlur = 10;
    ctx.globalAlpha = alpha;
    ctx.fillText(this.game.touchUI ? 'TAP TO START' : 'CLICK TO START', w / 2, h * 0.80);

    // Controls hint
    ctx.globalAlpha = 0.8;
    ctx.font = this.game.mobilePortrait ? CONFIG.mobile.subtitleFont : '15px monospace';
    ctx.fillStyle = CONFIG.palette.cyan;
    ctx.shadowBlur = 4;
    const hint = this.game.touchUI
      ? 'Touch: drag to steer · hold to fire'
      : 'Hold left click to fire · ESC to pause · survive the octopus waves';
    ctx.fillText(hint, w / 2, h * 0.87);
    ctx.restore();
  }

  pauseButtonRect() {
    const w = this.game.canvas.width;
    const h = this.game.canvas.height;
    const bw = Math.min(220, w - 60);
    const bh = 56;
    return { x: w / 2 - bw / 2, y: h * 0.50 - bh / 2, w: bw, h: bh };
  }

  drawPause(ctx) {
    const w = this.game.canvas.width;
    const h = this.game.canvas.height;
    const rect = this.pauseButtonRect();
    ctx.save();
    ctx.fillStyle = 'rgba(13,17,23,0.55)';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 48px monospace';
    ctx.fillStyle = CONFIG.palette.cyan;
    ctx.shadowColor = CONFIG.palette.cyan;
    ctx.shadowBlur = 16;
    ctx.fillText('PAUSED', w / 2, h * 0.38);

    // Pause button: visible on screen, tapping it resumes the game
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = CONFIG.palette.gold;
    ctx.lineWidth = 3;
    ctx.shadowColor = CONFIG.palette.gold;
    ctx.shadowBlur = 12;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    ctx.textBaseline = 'middle';
    ctx.font = 'bold 24px monospace';
    ctx.fillStyle = CONFIG.palette.gold;
    ctx.shadowColor = CONFIG.palette.gold;
    ctx.shadowBlur = 10;
    ctx.fillText('Пауза', w / 2, rect.y + rect.h / 2);

    ctx.textBaseline = 'alphabetic';
    ctx.font = '16px monospace';
    ctx.fillStyle = CONFIG.palette.cyan;
    ctx.shadowColor = CONFIG.palette.cyan;
    ctx.shadowBlur = 6;
    ctx.fillText(
      this.game.touchUI ? 'Нажми «Пауза», чтобы продолжить' : 'ESC или «Пауза» — продолжить',
      w / 2,
      h * 0.64
    );
    ctx.restore();
  }

  drawGameOver(ctx) {
    const w = this.game.canvas.width;
    const h = this.game.canvas.height;
    ctx.save();
    ctx.fillStyle = 'rgba(13,17,23,0.60)';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    ctx.font = 'bold 52px monospace';
    ctx.fillStyle = CONFIG.palette.pink;
    ctx.shadowColor = CONFIG.palette.pink;
    ctx.shadowBlur = 18;
    ctx.fillText('GAME OVER', w / 2, h * 0.30);

    ctx.shadowBlur = 6;
    ctx.font = '24px monospace';
    ctx.fillStyle = CONFIG.palette.cyan;
    ctx.fillText('FINAL SCORE: ' + Math.floor(this.game.score), w / 2, h * 0.42);
    ctx.fillStyle = CONFIG.palette.gold;
    ctx.fillText('LEVEL REACHED: ' + this.game.level, w / 2, h * 0.48);
    ctx.fillStyle = CONFIG.palette.pink;
    ctx.fillText('ENEMIES KILLED: ' + this.game.enemiesKilled, w / 2, h * 0.54);

    const pulse = 0.55 + 0.45 * Math.sin(this.game.time * 3);
    ctx.globalAlpha = pulse;
    ctx.font = '24px monospace';
    ctx.fillStyle = CONFIG.palette.cyan;
    ctx.shadowColor = CONFIG.palette.cyan;
    ctx.shadowBlur = 10;
    ctx.fillText(this.game.touchUI ? 'TAP TO RESTART' : 'CLICK TO RESTART', w / 2, h * 0.72);
    ctx.restore();
  }
}
