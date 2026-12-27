/**
 * config.js — Central tuning table for OCTOPUS INVADERS.
 * Responsibility: color palette, speeds, enemy stats, sizes, wave/boss/unleash/UI constants.
 * Edit values here to tune gameplay without touching logic.
 */
const CONFIG = {
  // ── Canvas / global ─────────────────────────────
  background: '#0D1117',
  maxParticles: 900,

  // ── Neon cyberpunk palette ──────────────────────
  palette: {
    cyan: '#4ECDC4',
    pink: '#FF4FA3',
    blue: '#3A86FF',
    purple: '#A855F7',
    green: '#3BFF7A',
    gold: '#FFD166',
    white: '#FFFFFF',
    body: '#2A2F3A',
    bodyDark: '#1B2029',
    eye: '#0B0F1A',
    rainbow: ['#FF4FA3', '#FFD166', '#3BFF7A', '#4ECDC4', '#3A86FF', '#A855F7'],
    engine: ['#FFB347', '#FFD166', '#FF7A1A'],
  },

  // ── Player / ship ───────────────────────────────
  player: {
    lerpFactor: 0.35,          // mouse tracking smoothing (do not drop below 0.2)
    shipRadius: 18,            // collision radius of ship core
    contactBuffer: 30,         // extra buffer for player-enemy contact collision
    maxHealth: 100,
    contactDamage: 15,
    inkDamage: 8,
    tentacleDamage: 10,
    fireIntervalMs: 90,        // rapid fire cadence (hold left click)
    bankAngle: 0.16,           // radians tilt when moving sideways
    bankFrames: 3,             // tilt animation frames
    startYOffset: 0.72,        // ship starts at 72% of screen height
    glow: { t1: '#4ECDC4', t2: '#3BFF7A', t3: '#FFD166', t4: '#FFFFFF' },
  },

  // ── Bullets ─────────────────────────────────────
  bullets: {
    speeds: { 1: 8, 2: 10, 3: 12, 4: 14 }, // px per 60fps-frame equivalent
    width: 4,                // collision radius = bullet width
    damage: 10,
    missileDamage: 12,
    beamDamage: 15,
    beamWidth: 14,
    trailInterval: 1,        // spawn trail particle every N frames
    life: 2.2,               // seconds before despawn
    homingTurn: 0.12,        // rad per frame toward nearest enemy
  },

  // ── Enemy stats & sizes ─────────────────────────
  enemies: {
    sizes: { small: 36, medium: 48, baby: 20, boss: 150 },
    small: { hp: 30, speed: 2.2, score: 10, sineAmp: 46, sineFreq: 0.035, color: '#FF4FA3' },
    medium: { hp: 60, speed: 1.4, score: 25, inkInterval: 2.4, inkSpeed: 3.2, inkSize: 12, color: '#3A86FF' },
    baby: { hp: 10, speed: 4.6, score: 8, zigzag: 0.9, color: '#4ECDC4' },
    boss: {
      hp: 600, speed: 1.2, score: 250, hoverY: 150,
      inkInterval: 0.55, inkSpeed: 3.0, inkSize: 14, color: '#A855F7',
      phases: 3, tentacleReach: 140,
    },
    hitFlashFrames: 3,
    contactCooldown: 1.0,    // seconds between contact damage ticks per enemy
    levelSpeedScale: 0.12,   // speed grows per level
    inkBlobRadius: 6,        // collision radius for ink blobs (size/2)
  },

  // ── Waves & levels ──────────────────────────────
  waves: {
    wavesPerLevel: 2,
    baseCount: 3,
    countPerLevel: 2,
    maxCount: 14,
    staggerMs: 140,
    rushCount: 6,            // mini-swarm before boss wave
    rushDelayMs: 900,        // boss spawns after mini-swarm starts
    levelClearDelayMs: 700,
  },

  // ── Boss ────────────────────────────────────────
  boss: {
    everyLevels: 5,
    phaseThresholds: [0.66, 0.33], // hp fraction boundaries for phases 2 and 3
    barWidth: 420,
    barHeight: 16,
    barY: 72,
  },

  // ── Upgrade tiers ───────────────────────────────
  upgrades: {
    everyLevels: 3,
    maxTier: 4,
    spreadPerLevel: 0.012,   // extra spread radians per level
    tierSpread: { 1: 0.0, 2: 0.0, 3: 0.18, 4: 0.24 },
  },

  // ── Unleash mode ────────────────────────────────
  unleash: {
    duration: 5,             // seconds
    multiplier: 3,
    orbSize: 22,
    orbSpeed: 1.2,
    orbDropChance: 1,        // medium/boss always drop orb
    ringRadiusStart: 46,
    ringRadiusEnd: 16,
    beamCount: 5,
    beamSpread: 0.42,
    chainRadius: 90,         // chain reaction explosion radius
    chainDamage: 25,
    chainDepth: 3,
  },

  // ── Shield (3 consecutive yellow bonuses) ───────
  shield: {
    requiredBonuses: 3,      // 3 consecutive yellow bonuses -> shield
    restoreBonuses: 5,       // 5 consecutive yellow bonuses -> full health restore
    duration: 5,             // seconds
    ringRadiusStart: 38,     // slightly smaller than green unleash ring (46)
    ringRadiusEnd: 14,       // shrinks like green ring (16)
    color: '#5AA9FF',        // blue protective shell
    impactSparks: 4,
    collisionDamage: 25,     // enemy hp damage when touching shield
    collisionCooldown: 0.8,  // seconds between shield collision damage ticks per enemy
  },

  // ── Particles ───────────────────────────────────
  particles: {
    engineTrailLife: 0.32,
    bulletTrailLife: 0.16,
    sparkLife: 0.2,
    inkLife: 0.7,
    explosionLife: 0.55,
    dustLife: 0.8,
    sparkleLife: 0.45,
  },

  // ── Background parallax ─────────────────────────
  background: {
    stars: { count: 170, speedMin: 0.5, speedMax: 2.2, depth: 0.15 },
    nebula: { count: 7, speedMin: 0.6, speedMax: 1.4, depth: 0.35 },
    planets: {
      farCount: 5, nearCount: 4,
      farSizeMin: 20, farSizeMax: 40, farOpacity: 0.4, farSpeedMin: 0.1, farSpeedMax: 0.2,
      nearSizeMin: 60, nearSizeMax: 100, nearOpacity: 1.0, nearSpeedMin: 0.5, nearSpeedMax: 0.8,
      depth: 0.6,
    },
    comets: { spawnEvery: 5.5, speedMin: 3.0, speedMax: 6.0, depth: 0.8, streakLen: 90 },
  },

  // ── UI ──────────────────────────────────────────
  ui: {
    font: '20px monospace',
    hudY: 40,
    padding: 20,
    titleFont: 'bold 56px monospace',
    healthBarWidth: 280,
    healthBarHeight: 14,
    healthBarBottomOffset: 34,
    unleashBarHeight: 8,
    comboMax: 30,
  },

  // ── Mobile portrait adaptation ──────────────────
  mobile: {
    portraitMaxWidth: 700,      // phone portrait width threshold
    enemyScale: 0.85,           // smaller enemies on portrait phones (harder to hit)
    enemySpeedBonus: 0.15,      // enemies move faster on portrait phones
    enemyHpScale: 1.15,         // slightly tougher enemies on portrait phones
    waveMargin: 30,             // enemies spread wider relative to narrow screen
    spreadScale: 0.45,          // tier bullet spread narrowed on portrait phones
    unleashBeamSpread: 0.12,    // 3.5× narrower than desktop 0.42 — bunch no longer covers screen
    unleashChainRadius: 65,     // smaller chain reaction radius on portrait phones
    unleashChainDamage: 20,
    unleashChainDepth: 2,
    hudFont: '16px monospace',
    previewScale: 0.8,
    subtitleFont: '14px monospace',
  },

  // ── Screen shake / flash ────────────────────────
  shake: {
    base: 1.5,               // halved intensity (was 3)
    perSize: 0.06,           // halved intensity (was 0.12)
    decay: 0.9,              // multiplier per frame-ish
    max: 13,                 // halved intensity (was 26)
    gameover: 9,             // halved intensity (was 18)
  },
  flash: { playerHitAlpha: 0.35, decay: 0.92 },
};

/** True on touch-capable devices (iPhone/iPad/Android phones). */
function isTouchDevice() {
  return ((navigator.maxTouchPoints || 0) > 0) ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
}

/** True on touch devices held in portrait orientation with phone-width screen. */
function isMobilePortrait() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  return isTouchDevice() && w <= CONFIG.mobile.portraitMaxWidth && h > w;
}
