import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAROUSEL_SCENES,
  CONTROL_CURSOR_DIAMETER_PX,
  DEFAULT_PREFERENCES,
  applyCarouselScene,
  computeCursorDiameterPx,
  computeCursorTransform,
  computeHeroFontScale,
  computeLensDimensions,
  computeMagneticOffset,
  computeMaskClipPath,
  computeMaxViewportRadius,
  findMatchingCarouselSceneIndex,
  getActiveHeroWords,
  getNextCarouselIndex,
  getNextTheme,
  intersectsLens,
  lerp,
  resolveCarouselIntervalSec,
  resolveInitialPalette,
  resolveInitialTheme,
  stepCursorPhysics,
  stepMagneticOffset,
  validateWordPair,
} from './cursor-math.js';

test('lerp interpolates cleanly across bounds', () => {
  assert.equal(lerp(0, 100, 0), 0);
  assert.equal(lerp(0, 100, 1), 100);
  assert.equal(lerp(20, 100, 0.25), 40);
});

test('computeCursorDiameterPx handles hero, project, idle, and control modes', () => {
  assert.equal(
    computeCursorDiameterPx({ viewportWidth: 1440, sizePreset: 'standard', mode: 'control' }),
    CONTROL_CURSOR_DIAMETER_PX
  );

  const idle = computeCursorDiameterPx({ viewportWidth: 1440, sizePreset: 'standard', mode: 'idle' });
  const project = computeCursorDiameterPx({ viewportWidth: 1440, sizePreset: 'standard', mode: 'project' });
  const hero = computeCursorDiameterPx({ viewportWidth: 1440, sizePreset: 'standard', mode: 'hero' });

  assert.ok(idle < project && project < hero);
  assert.equal(computeCursorDiameterPx({ viewportWidth: 390, sizePreset: 'standard', mode: 'hero' }), 116);
});

test('computeLensDimensions returns matching geometry for circle, squircle, and curtain', () => {
  const circle = computeLensDimensions({ diameter: 180, lensShape: 'circle', mode: 'hero' });
  assert.deepEqual(circle, { width: 180, height: 180, borderRadius: 90 });

  const squircle = computeLensDimensions({ diameter: 180, lensShape: 'squircle', mode: 'hero' });
  assert.equal(squircle.width, 180);
  assert.equal(squircle.height, 180);
  assert.ok(squircle.borderRadius > 20 && squircle.borderRadius < 90);

  const curtain = computeLensDimensions({ diameter: 180, lensShape: 'curtain', mode: 'hero' });
  assert.ok(curtain.height > curtain.width, 'curtain lens should be taller than wide');

  const control = computeLensDimensions({ diameter: 18, lensShape: 'curtain', mode: 'control' });
  assert.deepEqual(control, { width: 18, height: 18, borderRadius: 9 });
});

test('stepCursorPhysics converges with spring physics and respects reduced motion', () => {
  const snapped = stepCursorPhysics({
    current: { x: 0, y: 0, vx: 0, vy: 0, diameter: 30, vDiameter: 0 },
    target: { x: 500, y: 300, diameter: 180 },
    motionPreset: 'spring',
    reducedMotion: true,
  });
  assert.equal(snapped.x, 500);
  assert.equal(snapped.y, 300);
  assert.equal(snapped.diameter, 180);
  assert.equal(snapped.settled, true);

  let state = { x: 0, y: 0, vx: 0, vy: 0, diameter: 40, vDiameter: 0, settled: false };
  const target = { x: 300, y: 200, diameter: 180 };
  for (let i = 0; i < 180; i += 1) {
    state = stepCursorPhysics({
      current: state,
      target,
      motionPreset: 'spring',
      dtSeconds: 1 / 60,
      reducedMotion: false,
    });
    if (state.settled) break;
  }
  assert.equal(state.settled, true, 'damped spring must converge cleanly');
  assert.equal(state.x, 300);
  assert.equal(state.y, 200);
  assert.equal(state.diameter, 180);
});

test('computeMagneticOffset and stepMagneticOffset clamp and converge smoothly', () => {
  const rect = { left: 100, top: 100, width: 200, height: 100 };
  const centered = computeMagneticOffset({ pointerX: 200, pointerY: 150, rect });
  assert.deepEqual(centered, { x: 0, y: 0 });

  const pulled = computeMagneticOffset({
    pointerX: 300,
    pointerY: 200,
    rect,
    strength: 0.2,
    maxOffset: 12,
  });
  assert.equal(pulled.x, 12);
  assert.equal(pulled.y, 10);

  const disabled = computeMagneticOffset({ pointerX: 300, pointerY: 200, rect, enabled: false });
  assert.deepEqual(disabled, { x: 0, y: 0 });

  let mag = { x: 0, y: 0, settled: false };
  for (let i = 0; i < 60; i += 1) {
    mag = stepMagneticOffset({ current: mag, target: pulled, dtSeconds: 1 / 60 });
    if (mag.settled) break;
  }
  assert.equal(mag.settled, true);
  assert.equal(mag.x, 12);
  assert.equal(mag.y, 10);
});

test('intersectsLens detects overlapping and non-overlapping cursor bounds accurately', () => {
  const rect = { left: 200, top: 100, right: 600, bottom: 200, width: 400, height: 100 };

  assert.equal(
    intersectsLens({ cursorX: 160, cursorY: 150, lensWidth: 100, lensHeight: 100, rect }),
    true,
    'lens center just outside left edge still overlaps rect'
  );

  assert.equal(
    intersectsLens({ cursorX: 100, cursorY: 150, lensWidth: 100, lensHeight: 100, rect }),
    false,
    'lens completely clear of left edge does not intersect'
  );
});

test('computeHeroFontScale scales down long words to prevent overflow', () => {
  assert.equal(computeHeroFontScale(5), 1);
  assert.equal(computeHeroFontScale(6), 1);
  assert.equal(computeHeroFontScale(12), 0.5);
  assert.ok(computeHeroFontScale(9) < 1 && computeHeroFontScale(9) > 0.5);
});

test('computeMaskClipPath aligns circle, squircle, and curtain with 1px inset', () => {
  const maskRect = { left: 200, top: 150, width: 400, height: 200 };

  const circleClip = computeMaskClipPath({
    cursorX: 400,
    cursorY: 250,
    lensWidth: 180,
    lensHeight: 180,
    borderRadius: 90,
    lensShape: 'circle',
    maskRect,
    visible: true,
    active: true,
  });
  assert.equal(circleClip, 'circle(89.00px at 200.00px 100.00px)');

  const squircleClip = computeMaskClipPath({
    cursorX: 400,
    cursorY: 250,
    lensWidth: 180,
    lensHeight: 180,
    borderRadius: 46,
    lensShape: 'squircle',
    maskRect,
    visible: true,
    active: true,
  });
  assert.equal(squircleClip, 'inset(11.00px 111.00px 11.00px 111.00px round 45.00px)');

  const hidden = computeMaskClipPath({
    cursorX: 400,
    cursorY: 250,
    lensWidth: 180,
    lensHeight: 180,
    borderRadius: 90,
    lensShape: 'circle',
    maskRect,
    visible: false,
    active: true,
  });
  assert.equal(hidden, 'inset(50% 50% 50% 50%)');

  assert.equal(
    computeCursorTransform(400, 250),
    'translate3d(400.00px, 250.00px, 0) translate(-50%, -50%)'
  );
});

test('computeMaxViewportRadius reaches farthest viewport corner', () => {
  assert.equal(Math.round(computeMaxViewportRadius(0, 0, 300, 400)), 500);
  assert.equal(Math.round(computeMaxViewportRadius(150, 200, 300, 400)), 250);
});

test('validateWordPair rejects empty, invisible-only, and overlong words', () => {
  assert.equal(validateWordPair('', 'DARK').valid, false);
  assert.equal(validateWordPair('\u200B\uFEFF', 'DARK').valid, false);
  assert.equal(validateWordPair('SUPERLONGWORDNAME', 'OK').valid, false);

  const valid = validateWordPair('  form \u200B ', ' void ');
  assert.deepEqual(valid, { valid: true, base: 'FORM', mask: 'VOID', error: null });
});

test('theme, palette, and active hero word helpers work across default and custom pairs', () => {
  assert.equal(resolveInitialTheme({ savedTheme: 'dark' }), 'dark');
  assert.equal(resolveInitialTheme({ savedTheme: 'other' }), 'light');
  assert.equal(resolveInitialPalette('cobalt'), 'cobalt');
  assert.equal(resolveInitialPalette('unknown'), 'monochrome');
  assert.equal(getNextTheme('light'), 'dark');

  const defaultDark = getActiveHeroWords({ base: 'LIGHT', mask: 'DARK' }, 'dark');
  assert.equal(defaultDark.primaryWord, 'DARK');
  assert.equal(defaultDark.maskedWord, 'LIGHT');

  const customDark = getActiveHeroWords({ base: 'FORM', mask: 'VOID' }, 'dark');
  assert.equal(customDark.primaryWord, 'FORM');
  assert.equal(customDark.maskedWord, 'VOID');
});

test('carousel interval resolution and scene wrapping work deterministically', () => {
  assert.equal(resolveCarouselIntervalSec(3), 3);
  assert.equal(resolveCarouselIntervalSec('8'), 8);
  assert.equal(resolveCarouselIntervalSec(99), 5);
  assert.equal(resolveCarouselIntervalSec(null), 5);

  const count = CAROUSEL_SCENES.length;
  assert.equal(getNextCarouselIndex(0, 1, count), 1);
  assert.equal(getNextCarouselIndex(count - 1, 1, count), 0);
  assert.equal(getNextCarouselIndex(0, -1, count), count - 1);
});

test('applyCarouselScene updates all effect fields cleanly and detects theme changes', () => {
  const initial = { ...DEFAULT_PREFERENCES, wordPair: { ...DEFAULT_PREFERENCES.wordPair } };
  assert.equal(findMatchingCarouselSceneIndex(initial), 0);

  const step1 = applyCarouselScene(initial, 1);
  assert.equal(step1.index, 1);
  assert.equal(step1.themeChanged, false);
  assert.equal(step1.nextPrefs.palette, 'cobalt');
  assert.equal(step1.nextPrefs.lensShape, 'squircle');
  assert.deepEqual(step1.nextPrefs.wordPair, { base: 'FORM', mask: 'VOID' });
  assert.equal(initial.palette, 'monochrome', 'must not mutate input prefs');

  const step2 = applyCarouselScene(step1.nextPrefs, 2);
  assert.equal(step2.themeChanged, true);
  assert.equal(step2.nextPrefs.theme, 'dark');
  assert.equal(step2.nextPrefs.palette, 'vermilion');
  assert.equal(step2.nextPrefs.lensShape, 'curtain');
  assert.equal(findMatchingCarouselSceneIndex(step2.nextPrefs), 2);
});
