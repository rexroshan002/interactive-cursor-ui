export const MOTION_PRESETS = {
  instant: { label: 'Instant', mode: 'lerp', factor: 1 },
  smooth: { label: 'Smooth', mode: 'lerp', factor: 0.2 },
  spring: { label: 'Spring', mode: 'spring', stiffness: 260, damping: 21 },
};

export const LENS_SHAPES = {
  circle: { label: 'Circle' },
  squircle: { label: 'Squircle' },
  curtain: { label: 'Curtain' },
};

export const SIZE_PRESETS = {
  compact: {
    label: 'Compact',
    idleVw: 2.0,
    idleMin: 20,
    idleMax: 30,
    heroVw: 8.5,
    heroMin: 88,
    heroMax: 146,
    projectVw: 7.2,
    projectMin: 76,
    projectMax: 124,
  },
  standard: {
    label: 'Standard',
    idleVw: 2.8,
    idleMin: 26,
    idleMax: 42,
    heroVw: 12.5,
    heroMin: 116,
    heroMax: 206,
    projectVw: 9.8,
    projectMin: 98,
    projectMax: 164,
  },
  oversized: {
    label: 'Oversized',
    idleVw: 3.8,
    idleMin: 34,
    idleMax: 56,
    heroVw: 16.8,
    heroMin: 148,
    heroMax: 272,
    projectVw: 13.0,
    projectMin: 124,
    projectMax: 214,
  },
};

export const PALETTES = {
  monochrome: { label: 'Monochrome' },
  cobalt: { label: 'Cobalt' },
  vermilion: { label: 'Vermilion' },
  acid: { label: 'Acid' },
};

export const WORD_PRESETS = [
  { id: 'light-dark', base: 'LIGHT', mask: 'DARK' },
  { id: 'form-void', base: 'FORM', mask: 'VOID' },
  { id: 'noise-signal', base: 'NOISE', mask: 'SIGNAL' },
  { id: 'still-motion', base: 'STILL', mask: 'MOTION' },
];

export const CAROUSEL_INTERVALS_SEC = [3, 5, 8, 12];

export const CAROUSEL_SCENES = [
  {
    id: 'swiss-aperture',
    label: 'Swiss Aperture',
    theme: 'light',
    palette: 'monochrome',
    motion: 'spring',
    lensShape: 'circle',
    lensSize: 'standard',
    wordPair: { base: 'LIGHT', mask: 'DARK' },
  },
  {
    id: 'cobalt-squircle',
    label: 'Cobalt Squircle',
    theme: 'light',
    palette: 'cobalt',
    motion: 'smooth',
    lensShape: 'squircle',
    lensSize: 'oversized',
    wordPair: { base: 'FORM', mask: 'VOID' },
  },
  {
    id: 'vermilion-curtain',
    label: 'Vermilion Curtain',
    theme: 'dark',
    palette: 'vermilion',
    motion: 'spring',
    lensShape: 'curtain',
    lensSize: 'standard',
    wordPair: { base: 'NOISE', mask: 'SIGNAL' },
  },
  {
    id: 'acid-optics',
    label: 'Acid Optics',
    theme: 'dark',
    palette: 'acid',
    motion: 'instant',
    lensShape: 'circle',
    lensSize: 'compact',
    wordPair: { base: 'STILL', mask: 'MOTION' },
  },
  {
    id: 'obsidian-curtain',
    label: 'Obsidian Curtain',
    theme: 'dark',
    palette: 'monochrome',
    motion: 'spring',
    lensShape: 'curtain',
    lensSize: 'oversized',
    wordPair: { base: 'LIGHT', mask: 'DARK' },
  },
  {
    id: 'cobalt-studio',
    label: 'Cobalt Studio',
    theme: 'dark',
    palette: 'cobalt',
    motion: 'spring',
    lensShape: 'squircle',
    lensSize: 'standard',
    wordPair: { base: 'FORM', mask: 'VOID' },
  },
];

export const DEFAULT_PREFERENCES = {
  theme: 'light',
  palette: 'monochrome',
  motion: 'spring',
  magnetic: true,
  lensShape: 'circle',
  lensSize: 'standard',
  wordPair: { base: 'LIGHT', mask: 'DARK' },
  soundEnabled: false,
  carouselEnabled: true,
  carouselIntervalSec: 5,
};

export const CONTROL_CURSOR_DIAMETER_PX = 18;
export const SETTLE_POS_EPSILON = 0.05;
export const SETTLE_VEL_EPSILON = 0.08;
export const MAX_DT_SECONDS = 0.032;
export const MAX_WORD_LENGTH = 12;

const INVISIBLE_CHARS_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g;

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function lerp(current, target, factor) {
  if (factor >= 1) return target;
  if (factor <= 0) return current;
  return current + (target - current) * factor;
}

/**
 * Computes base cursor diameter in px for the viewport, size preset, and
 * interaction mode ('idle' | 'hero' | 'project' | 'control').
 */
export function computeCursorDiameterPx({
  viewportWidth,
  sizePreset = 'standard',
  mode = 'idle',
}) {
  if (mode === 'control') {
    return CONTROL_CURSOR_DIAMETER_PX;
  }

  const preset = SIZE_PRESETS[sizePreset] ?? SIZE_PRESETS.standard;
  const vw = Math.max(0, Number(viewportWidth) || 0);

  if (mode === 'hero') {
    return clamp((vw * preset.heroVw) / 100, preset.heroMin, preset.heroMax);
  }

  if (mode === 'project') {
    return clamp((vw * preset.projectVw) / 100, preset.projectMin, preset.projectMax);
  }

  return clamp((vw * preset.idleVw) / 100, preset.idleMin, preset.idleMax);
}

/**
 * Computes exact width, height, and border-radius for the current lens shape
 * so the cursor element and CSS clip-path stay mathematically identical.
 */
export function computeLensDimensions({ diameter, lensShape = 'circle', mode = 'idle' }) {
  const d = Math.max(0, Number(diameter) || 0);

  if (mode === 'control') {
    return {
      width: d,
      height: d,
      borderRadius: d / 2,
    };
  }

  if (lensShape === 'squircle') {
    return {
      width: d,
      height: d,
      borderRadius: d * 0.26,
    };
  }

  if (lensShape === 'curtain') {
    const isExpanded = mode === 'hero' || mode === 'project';
    const width = isExpanded ? d * 0.62 : d * 0.72;
    const height = isExpanded ? d * 1.32 : d * 1.15;
    return {
      width,
      height,
      borderRadius: Math.min(10, width * 0.14),
    };
  }

  return {
    width: d,
    height: d,
    borderRadius: d / 2,
  };
}

/**
 * Advances cursor position and diameter one frame using either exponential lerp
 * or a frame-rate-clamped semi-implicit Euler damped spring.
 */
export function stepCursorPhysics({
  current,
  target,
  motionPreset = 'spring',
  dtSeconds = 1 / 60,
  reducedMotion = false,
}) {
  if (reducedMotion || motionPreset === 'instant') {
    return {
      x: target.x,
      y: target.y,
      vx: 0,
      vy: 0,
      diameter: target.diameter,
      vDiameter: 0,
      settled: true,
    };
  }

  const preset = MOTION_PRESETS[motionPreset] ?? MOTION_PRESETS.smooth;
  const dt = clamp(Number(dtSeconds) || 1 / 60, 0.001, MAX_DT_SECONDS);

  if (preset.mode === 'spring') {
    const k = preset.stiffness;
    const c = preset.damping;

    const ax = (target.x - current.x) * k - (current.vx || 0) * c;
    const ay = (target.y - current.y) * k - (current.vy || 0) * c;

    let vx = (current.vx || 0) + ax * dt;
    let vy = (current.vy || 0) + ay * dt;
    let nextX = current.x + vx * dt;
    let nextY = current.y + vy * dt;

    const dk = 290;
    const dc = 24;
    const ad = (target.diameter - current.diameter) * dk - (current.vDiameter || 0) * dc;
    let vDiameter = (current.vDiameter || 0) + ad * dt;
    let nextDiameter = Math.max(4, current.diameter + vDiameter * dt);

    const posSettled =
      Math.abs(target.x - nextX) < SETTLE_POS_EPSILON &&
      Math.abs(target.y - nextY) < SETTLE_POS_EPSILON &&
      Math.abs(vx) < SETTLE_VEL_EPSILON &&
      Math.abs(vy) < SETTLE_VEL_EPSILON;

    const diamSettled =
      Math.abs(target.diameter - nextDiameter) < SETTLE_POS_EPSILON &&
      Math.abs(vDiameter) < SETTLE_VEL_EPSILON;

    if (posSettled) {
      nextX = target.x;
      nextY = target.y;
      vx = 0;
      vy = 0;
    }

    if (diamSettled) {
      nextDiameter = target.diameter;
      vDiameter = 0;
    }

    return {
      x: nextX,
      y: nextY,
      vx,
      vy,
      diameter: nextDiameter,
      vDiameter,
      settled: posSettled && diamSettled,
    };
  }

  const frameScale = dt / (1 / 60);
  const posAlpha = 1 - Math.pow(1 - preset.factor, frameScale);
  const diamAlpha = 1 - Math.pow(1 - 0.24, frameScale);

  let nextX = lerp(current.x, target.x, posAlpha);
  let nextY = lerp(current.y, target.y, posAlpha);
  let nextDiameter = lerp(current.diameter, target.diameter, diamAlpha);

  if (Math.abs(target.x - nextX) < SETTLE_POS_EPSILON) nextX = target.x;
  if (Math.abs(target.y - nextY) < SETTLE_POS_EPSILON) nextY = target.y;
  if (Math.abs(target.diameter - nextDiameter) < SETTLE_POS_EPSILON) {
    nextDiameter = target.diameter;
  }

  const settled =
    nextX === target.x && nextY === target.y && nextDiameter === target.diameter;

  return {
    x: nextX,
    y: nextY,
    vx: 0,
    vy: 0,
    diameter: nextDiameter,
    vDiameter: 0,
    settled,
  };
}

/**
 * Computes bounded magnetic pull offset (px) for an interactive target element
 * based on pointer distance from the target's center.
 */
export function computeMagneticOffset({
  pointerX,
  pointerY,
  rect,
  strength = 0.16,
  maxOffset = 14,
  enabled = true,
  reducedMotion = false,
}) {
  if (!enabled || reducedMotion || !rect || rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0 };
  }

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const dx = (pointerX - centerX) * strength;
  const dy = (pointerY - centerY) * strength;

  return {
    x: clamp(dx, -maxOffset, maxOffset),
    y: clamp(dy, -maxOffset, maxOffset),
  };
}

/**
 * Smoothly steps magnetic element displacement inside the unified rAF loop so
 * DOM transform and mask geometry stay frame-locked without CSS transition lag.
 */
export function stepMagneticOffset({
  current,
  target,
  dtSeconds = 1 / 60,
  reducedMotion = false,
}) {
  if (reducedMotion) {
    return { x: target.x, y: target.y, settled: true };
  }

  const dt = clamp(Number(dtSeconds) || 1 / 60, 0.001, MAX_DT_SECONDS);
  const alpha = 1 - Math.pow(1 - 0.22, dt / (1 / 60));

  let nextX = lerp(current.x, target.x, alpha);
  let nextY = lerp(current.y, target.y, alpha);

  if (Math.abs(target.x - nextX) < SETTLE_POS_EPSILON) nextX = target.x;
  if (Math.abs(target.y - nextY) < SETTLE_POS_EPSILON) nextY = target.y;

  return {
    x: nextX,
    y: nextY,
    settled: nextX === target.x && nextY === target.y,
  };
}

/**
 * Checks whether the live cursor lens rectangle intersects a mask element's
 * bounding rect so spring-trailing exits and seam crossings stay inverted.
 */
export function intersectsLens({ cursorX, cursorY, lensWidth, lensHeight, rect }) {
  if (!rect || rect.width <= 0 || rect.height <= 0 || lensWidth <= 0 || lensHeight <= 0) {
    return false;
  }

  const halfW = lensWidth / 2;
  const halfH = lensHeight / 2;

  return (
    cursorX + halfW >= rect.left &&
    cursorX - halfW <= rect.right &&
    cursorY + halfH >= rect.top &&
    cursorY - halfH <= rect.bottom
  );
}

/**
 * Computes pixel-locked CSS clip-path for Circle, Squircle, or Curtain lenses
 * with a 1px anti-aliasing inset so masked text never halos outside the cursor.
 */
export function computeMaskClipPath({
  cursorX,
  cursorY,
  lensWidth,
  lensHeight,
  borderRadius,
  lensShape = 'circle',
  maskRect,
  visible = true,
  active = true,
}) {
  if (!visible || !active || !maskRect) {
    return 'inset(50% 50% 50% 50%)';
  }

  const relX = cursorX - maskRect.left;
  const relY = cursorY - maskRect.top;

  if (lensShape === 'circle') {
    const radius = Math.max(0, Math.min(lensWidth, lensHeight) / 2 - 1);
    return `circle(${radius.toFixed(2)}px at ${relX.toFixed(2)}px ${relY.toFixed(2)}px)`;
  }

  const halfW = Math.max(0, lensWidth / 2 - 1);
  const halfH = Math.max(0, lensHeight / 2 - 1);

  if (halfW <= 0 || halfH <= 0) {
    return 'inset(50% 50% 50% 50%)';
  }

  const top = relY - halfH;
  const left = relX - halfW;
  const right = maskRect.width - (relX + halfW);
  const bottom = maskRect.height - (relY + halfH);
  const innerRadius = Math.max(0, (borderRadius || 0) - 1);

  return `inset(${top.toFixed(2)}px ${right.toFixed(2)}px ${bottom.toFixed(2)}px ${left.toFixed(2)}px round ${innerRadius.toFixed(2)}px)`;
}

export function computeCursorTransform(x, y) {
  return `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%)`;
}

/**
 * Computes responsive font scale for custom hero words up to 12 characters so
 * long words never overflow desktop or 390px mobile viewports.
 */
export function computeHeroFontScale(maxCharLength) {
  const len = Math.max(1, Number(maxCharLength) || 5);
  if (len <= 6) return 1;
  return Number(clamp(6 / len, 0.48, 1).toFixed(3));
}

/**
 * Computes the radius needed for a circular ink-flood transition originating at
 * (originX, originY) to completely cover the viewport.
 */
export function computeMaxViewportRadius(originX, originY, viewportWidth, viewportHeight) {
  const maxX = Math.max(originX, viewportWidth - originX);
  const maxY = Math.max(originY, viewportHeight - originY);
  return Math.hypot(maxX, maxY);
}

/**
 * Validates and normalizes user-entered Base and Masked hero words.
 * Strips invisible control/zero-width characters and rejects empty inputs.
 */
export function validateWordPair(rawBase, rawMask) {
  const clean = (val) =>
    String(val ?? '')
      .replace(INVISIBLE_CHARS_RE, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();

  const base = clean(rawBase);
  const mask = clean(rawMask);

  if (!base || !mask) {
    return {
      valid: false,
      base,
      mask,
      error: 'Enter both a base word and a masked word.',
    };
  }

  if (base.length > MAX_WORD_LENGTH || mask.length > MAX_WORD_LENGTH) {
    return {
      valid: false,
      base: base.slice(0, MAX_WORD_LENGTH),
      mask: mask.slice(0, MAX_WORD_LENGTH),
      error: `Keep each word to ${MAX_WORD_LENGTH} characters or fewer.`,
    };
  }

  return {
    valid: true,
    base,
    mask,
    error: null,
  };
}

export function resolveInitialTheme({ savedTheme } = {}) {
  return savedTheme === 'dark' ? 'dark' : 'light';
}

export function resolveInitialPalette(savedPalette) {
  return savedPalette && PALETTES[savedPalette] ? savedPalette : 'monochrome';
}

export function getNextTheme(currentTheme) {
  return currentTheme === 'light' ? 'dark' : 'light';
}

/**
 * Resolves the visible primary & masked hero words for the active theme.
 * When using the signature LIGHT / DARK pair, polarity flips the pair cleanly;
 * custom pairs preserve the user's Base and Masked roles across both themes.
 */
export function getActiveHeroWords(wordPair, theme) {
  const base = wordPair?.base || 'LIGHT';
  const mask = wordPair?.mask || 'DARK';
  const isDefaultLightDark = base === 'LIGHT' && mask === 'DARK';
  const isDark = theme === 'dark';

  const primaryWord = isDefaultLightDark && isDark ? 'DARK' : base;
  const maskedWord = isDefaultLightDark && isDark ? 'LIGHT' : mask;

  return {
    primaryWord,
    maskedWord,
    toggleAction: isDark ? 'Light mode' : 'Dark mode',
    ariaLabel: `${primaryWord} wordmark, ${isDark ? 'dark' : 'light'} mode active. Activate to switch to ${isDark ? 'light' : 'dark'} mode`,
  };
}

export function resolveCarouselIntervalSec(value) {
  const num = Number(value);
  return CAROUSEL_INTERVALS_SEC.includes(num) ? num : DEFAULT_PREFERENCES.carouselIntervalSec;
}

export function getNextCarouselIndex(currentIndex, step = 1, total = CAROUSEL_SCENES.length) {
  const count = Math.max(1, Number(total) || CAROUSEL_SCENES.length);
  const base = Number.isFinite(Number(currentIndex)) ? Math.trunc(Number(currentIndex)) : 0;
  const delta = Number.isFinite(Number(step)) ? Math.trunc(Number(step)) : 1;
  return (((base + delta) % count) + count) % count;
}

export function findMatchingCarouselSceneIndex(prefs) {
  if (!prefs) return -1;
  return CAROUSEL_SCENES.findIndex(
    (scene) =>
      scene.theme === prefs.theme &&
      scene.palette === prefs.palette &&
      scene.motion === prefs.motion &&
      scene.lensShape === prefs.lensShape &&
      scene.lensSize === prefs.lensSize &&
      scene.wordPair.base === prefs.wordPair?.base &&
      scene.wordPair.mask === prefs.wordPair?.mask
  );
}

export function applyCarouselScene(prefs, sceneIndex) {
  const index = getNextCarouselIndex(sceneIndex, 0, CAROUSEL_SCENES.length);
  const scene = CAROUSEL_SCENES[index];
  const prevTheme = prefs?.theme ?? DEFAULT_PREFERENCES.theme;

  return {
    index,
    scene,
    themeChanged: scene.theme !== prevTheme,
    nextPrefs: {
      ...prefs,
      theme: scene.theme,
      palette: scene.palette,
      motion: scene.motion,
      lensShape: scene.lensShape,
      lensSize: scene.lensSize,
      wordPair: { base: scene.wordPair.base, mask: scene.wordPair.mask },
    },
  };
}
