import {
  CAROUSEL_SCENES,
  DEFAULT_PREFERENCES,
  LENS_SHAPES,
  MOTION_PRESETS,
  PALETTES,
  SIZE_PRESETS,
  WORD_PRESETS,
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
  resolveCarouselIntervalSec,
  resolveInitialPalette,
  resolveInitialTheme,
  stepCursorPhysics,
  stepMagneticOffset,
  validateWordPair,
} from './cursor-math.js';
import { SELECTED_WORKS } from './projects-data.js';
import { createSoundEngine } from './sound-engine.js';

const STORAGE_KEY = 'interactive-cursor-ui:prefs:v2';
const TOUCH_DRAG_THRESHOLD_PX = 10;

function loadPreferences(reducedMotionDefault = false) {
  const fallback = {
    ...DEFAULT_PREFERENCES,
    wordPair: { ...DEFAULT_PREFERENCES.wordPair },
    carouselEnabled: reducedMotionDefault ? false : DEFAULT_PREFERENCES.carouselEnabled,
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);

    const validatedWords = validateWordPair(
      parsed?.wordPair?.base ?? DEFAULT_PREFERENCES.wordPair.base,
      parsed?.wordPair?.mask ?? DEFAULT_PREFERENCES.wordPair.mask
    );

    return {
      theme: resolveInitialTheme({ savedTheme: parsed?.theme }),
      palette: resolveInitialPalette(parsed?.palette),
      motion: MOTION_PRESETS[parsed?.motion] ? parsed.motion : DEFAULT_PREFERENCES.motion,
      magnetic: typeof parsed?.magnetic === 'boolean' ? parsed.magnetic : DEFAULT_PREFERENCES.magnetic,
      lensShape: LENS_SHAPES[parsed?.lensShape] ? parsed.lensShape : DEFAULT_PREFERENCES.lensShape,
      lensSize: SIZE_PRESETS[parsed?.lensSize] ? parsed.lensSize : DEFAULT_PREFERENCES.lensSize,
      wordPair: validatedWords.valid
        ? { base: validatedWords.base, mask: validatedWords.mask }
        : { ...DEFAULT_PREFERENCES.wordPair },
      soundEnabled: Boolean(parsed?.soundEnabled),
      carouselEnabled:
        typeof parsed?.carouselEnabled === 'boolean'
          ? parsed.carouselEnabled
          : fallback.carouselEnabled,
      carouselIntervalSec: resolveCarouselIntervalSec(parsed?.carouselIntervalSec),
    };
  } catch {
    return fallback;
  }
}

function savePreferences(prefs) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

function clearPreferences() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

function createTextSpan(className, text, { ariaHidden = false } = {}) {
  const span = document.createElement('span');
  if (className) span.className = className;
  span.textContent = text;
  if (ariaHidden) span.setAttribute('aria-hidden', 'true');
  return span;
}

function init() {
  const cursor = document.querySelector('#cursor');
  const logoButton = document.querySelector('#logoButton');
  const logo = document.querySelector('#logo');
  const logoMask = document.querySelector('#logoMask');
  const themeToggleBtn = document.querySelector('#themeToggleBtn');
  const stageHint = document.querySelector('#stageHint');
  const srStatus = document.querySelector('#srStatus');

  const wordPresetBtns = Array.from(document.querySelectorAll('[data-word-preset]'));
  const editWordsToggle = document.querySelector('#editWordsToggle');
  const wordEditorForm = document.querySelector('#wordEditorForm');
  const baseWordInput = document.querySelector('#baseWordInput');
  const maskWordInput = document.querySelector('#maskWordInput');
  const wordEditorError = document.querySelector('#wordEditorError');

  const motionBtns = Array.from(document.querySelectorAll('[data-motion]'));
  const shapeBtns = Array.from(document.querySelectorAll('[data-shape]'));
  const sizeBtns = Array.from(document.querySelectorAll('[data-size]'));
  const paletteBtns = Array.from(document.querySelectorAll('[data-palette-btn]'));
  const magneticToggleBtn = document.querySelector('#magneticToggleBtn');
  const soundToggleBtn = document.querySelector('#soundToggleBtn');
  const resetDefaultsBtn = document.querySelector('#resetDefaultsBtn');

  const carouselToggleBtn = document.querySelector('#carouselToggleBtn');
  const carouselIntervalBtns = Array.from(document.querySelectorAll('[data-carousel-interval]'));
  const carouselSceneMeta = document.querySelector('#carouselSceneMeta');
  const carouselPrevBtn = document.querySelector('#carouselPrevBtn');
  const carouselNextBtn = document.querySelector('#carouselNextBtn');
  const carouselProgressBar = document.querySelector('#carouselProgressBar');

  const worksList = document.querySelector('#worksList');
  const projectModal = document.querySelector('#projectModal');
  const modalCloseBtn = document.querySelector('#modalCloseBtn');
  const modalPrevBtn = document.querySelector('#modalPrevBtn');
  const modalNextBtn = document.querySelector('#modalNextBtn');
  const modalIndex = document.querySelector('#modalIndex');
  const modalDiscipline = document.querySelector('#modalDiscipline');
  const modalYear = document.querySelector('#modalYear');
  const modalTitle = document.querySelector('#modalTitle');
  const modalRole = document.querySelector('#modalRole');
  const modalSummary = document.querySelector('#modalSummary');
  const modalChallenge = document.querySelector('#modalChallenge');
  const modalMechanic = document.querySelector('#modalMechanic');
  const modalDeliverables = document.querySelector('#modalDeliverables');
  const modalOutcome = document.querySelector('#modalOutcome');

  if (!cursor || !logoButton || !logo || !logoMask || !themeToggleBtn || !worksList) {
    return;
  }

  const sound = createSoundEngine();
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarsePointerQuery = window.matchMedia('(pointer: coarse)');

  let reducedMotion = reducedMotionQuery.matches;
  let prefs = loadPreferences(reducedMotion);
  sound.setEnabled(prefs.soundEnabled, { announce: false });

  const announceStatus = (message) => {
    if (!srStatus) return;
    srStatus.textContent = '';
    window.requestAnimationFrame(() => {
      srStatus.textContent = message;
    });
  };

  /* ========================= */
  /* Render Selected Works     */
  /* ========================= */

  const workRowEntries = SELECTED_WORKS.map((project, idx) => {
    const itemEl = document.createElement('li');
    itemEl.className = 'work-item';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'work-row';
    btn.dataset.projectId = project.id;
    btn.dataset.projectIndex = String(idx);
    btn.setAttribute(
      'aria-label',
      `${project.index}. ${project.title}, ${project.discipline}, ${project.year}. Open case study`
    );

    const baseLayer = document.createElement('span');
    baseLayer.className = 'work-row-layer work-row-base';

    const baseMeta = document.createElement('span');
    baseMeta.className = 'work-meta tabular-nums';
    baseMeta.append(
      createTextSpan('', project.discipline),
      createTextSpan('', '·', { ariaHidden: true }),
      createTextSpan('', project.year)
    );

    baseLayer.append(
      createTextSpan('work-index tabular-nums', `${project.index}.`),
      createTextSpan('work-title', project.title),
      baseMeta
    );

    const maskLayer = document.createElement('span');
    maskLayer.className = 'work-row-layer work-row-mask';
    maskLayer.setAttribute('aria-hidden', 'true');
    maskLayer.append(
      createTextSpan('work-index tabular-nums', `${project.index}.`),
      createTextSpan('work-masked-tagline', project.maskedTagline),
      createTextSpan('work-meta', 'Open study →')
    );

    btn.append(baseLayer, maskLayer);
    itemEl.append(btn);
    worksList.append(itemEl);

    return {
      project,
      index: idx,
      rowEl: btn,
      maskEl: maskLayer,
      rect: null,
    };
  });

  /* ========================= */
  /* Cursor & Magnetic State   */
  /* ========================= */

  let cursorMode = 'idle'; // 'idle' | 'hero' | 'project' | 'control'
  let cursorVisible = false;
  let activeWorkEntry = null;
  let activeProjectIndex = 0;
  let lastModalTrigger = null;
  let activeViewTransition = null;

  let isTouchScrubbing = false;
  let touchMoved = false;
  let touchStartX = 0;
  let touchStartY = 0;
  let rafId = null;
  let lastFrameMs = 0;

  // Track frame-locked magnetic state for hero and primary CTA button
  const magneticTrackers = [
    {
      el: logoButton,
      kind: 'hero',
      strength: 0.085,
      maxOffset: 16,
      baseRect: null,
      current: { x: 0, y: 0 },
      target: { x: 0, y: 0 },
    },
    {
      el: themeToggleBtn,
      kind: 'button',
      strength: 0.22,
      maxOffset: 8,
      baseRect: null,
      current: { x: 0, y: 0 },
      target: { x: 0, y: 0 },
    },
  ];

  const heroMagnetic = magneticTrackers[0];

  const current = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    vx: 0,
    vy: 0,
    diameter: computeCursorDiameterPx({
      viewportWidth: window.innerWidth,
      sizePreset: prefs.lensSize,
      mode: 'idle',
    }),
    vDiameter: 0,
  };

  const target = {
    x: current.x,
    y: current.y,
    diameter: current.diameter,
  };

  let heroMaskBaseRect = logoMask.getBoundingClientRect();

  const refreshRects = () => {
    // Capture untransformed base rects cleanly without magnetic offset distortion
    const rawHeroMaskRect = logoMask.getBoundingClientRect();
    heroMaskBaseRect = {
      left: rawHeroMaskRect.left - heroMagnetic.current.x,
      top: rawHeroMaskRect.top - heroMagnetic.current.y,
      right: rawHeroMaskRect.right - heroMagnetic.current.x,
      bottom: rawHeroMaskRect.bottom - heroMagnetic.current.y,
      width: rawHeroMaskRect.width,
      height: rawHeroMaskRect.height,
    };

    magneticTrackers.forEach((tracker) => {
      const r = tracker.el.getBoundingClientRect();
      tracker.baseRect = {
        left: r.left - tracker.current.x,
        top: r.top - tracker.current.y,
        right: r.right - tracker.current.x,
        bottom: r.bottom - tracker.current.y,
        width: r.width,
        height: r.height,
      };
    });

    workRowEntries.forEach((entry) => {
      entry.rect = entry.maskEl.getBoundingClientRect();
    });
  };

  const syncTargetDiameter = () => {
    target.diameter = computeCursorDiameterPx({
      viewportWidth: window.innerWidth,
      sizePreset: prefs.lensSize,
      mode: cursorMode,
    });
  };

  const resetAllMagneticTargets = () => {
    magneticTrackers.forEach((tracker) => {
      tracker.target.x = 0;
      tracker.target.y = 0;
    });
  };

  const updateMagneticTargets = (pointerX, pointerY, targetEl) => {
    if (projectModal?.open || !prefs.magnetic || reducedMotion) {
      resetAllMagneticTargets();
      return;
    }

    const activeEl = targetEl instanceof Element ? targetEl.closest('[data-magnetic]') : null;

    magneticTrackers.forEach((tracker) => {
      if (tracker.el !== activeEl) {
        tracker.target.x = 0;
        tracker.target.y = 0;
        return;
      }

      if (!tracker.baseRect) {
        refreshRects();
      }

      const offset = computeMagneticOffset({
        pointerX,
        pointerY,
        rect: tracker.baseRect,
        strength: tracker.strength,
        maxOffset: tracker.maxOffset,
        enabled: prefs.magnetic,
        reducedMotion,
      });

      tracker.target.x = offset.x;
      tracker.target.y = offset.y;
    });
  };

  const renderFrame = () => {
    const modalOpen = Boolean(projectModal?.open);
    const effectiveMode = modalOpen ? 'control' : cursorMode;
    const dims = computeLensDimensions({
      diameter: current.diameter,
      lensShape: prefs.lensShape,
      mode: effectiveMode,
    });

    // Apply frame-locked magnetic transforms
    magneticTrackers.forEach((tracker) => {
      if (tracker.current.x === 0 && tracker.current.y === 0) {
        tracker.el.style.transform = '';
      } else {
        tracker.el.style.transform = `translate3d(${tracker.current.x.toFixed(2)}px, ${tracker.current.y.toFixed(2)}px, 0)`;
      }
    });

    cursor.style.width = `${dims.width.toFixed(2)}px`;
    cursor.style.height = `${dims.height.toFixed(2)}px`;
    cursor.style.borderRadius = `${dims.borderRadius.toFixed(2)}px`;
    cursor.style.transform = computeCursorTransform(current.x, current.y);
    cursor.classList.toggle('is-visible', cursorVisible && !modalOpen);
    cursor.classList.toggle('is-control', effectiveMode === 'control');

    const lensCanMask = cursorVisible && !modalOpen && effectiveMode !== 'control';

    // Derive exact live hero mask rect from untransformed base rect + current magnetic offset
    const liveHeroRect = {
      left: heroMaskBaseRect.left + heroMagnetic.current.x,
      top: heroMaskBaseRect.top + heroMagnetic.current.y,
      right: heroMaskBaseRect.right + heroMagnetic.current.x,
      bottom: heroMaskBaseRect.bottom + heroMagnetic.current.y,
      width: heroMaskBaseRect.width,
      height: heroMaskBaseRect.height,
    };

    const heroOverlaps =
      lensCanMask &&
      intersectsLens({
        cursorX: current.x,
        cursorY: current.y,
        lensWidth: dims.width,
        lensHeight: dims.height,
        rect: liveHeroRect,
      });

    logoMask.style.clipPath = computeMaskClipPath({
      cursorX: current.x,
      cursorY: current.y,
      lensWidth: dims.width,
      lensHeight: dims.height,
      borderRadius: dims.borderRadius,
      lensShape: prefs.lensShape,
      maskRect: liveHeroRect,
      visible: cursorVisible,
      active: heroOverlaps,
    });

    // Evaluate true geometric lens overlap for every Selected Works row so
    // seam crossings between adjacent rows stay seamlessly inverted
    workRowEntries.forEach((entry) => {
      if (!lensCanMask) {
        entry.maskEl.style.clipPath = 'inset(50% 50% 50% 50%)';
        return;
      }

      if (!entry.rect) {
        entry.rect = entry.maskEl.getBoundingClientRect();
      }

      const rowOverlaps = intersectsLens({
        cursorX: current.x,
        cursorY: current.y,
        lensWidth: dims.width,
        lensHeight: dims.height,
        rect: entry.rect,
      });

      if (!rowOverlaps) {
        entry.maskEl.style.clipPath = 'inset(50% 50% 50% 50%)';
        return;
      }

      entry.maskEl.style.clipPath = computeMaskClipPath({
        cursorX: current.x,
        cursorY: current.y,
        lensWidth: dims.width,
        lensHeight: dims.height,
        borderRadius: dims.borderRadius,
        lensShape: prefs.lensShape,
        maskRect: entry.rect,
        visible: cursorVisible,
        active: true,
      });
    });
  };

  const scheduleTick = () => {
    if (rafId !== null) return;
    lastFrameMs = performance.now();
    rafId = window.requestAnimationFrame(tick);
  };

  const tick = (nowMs) => {
    rafId = null;
    const dtSeconds = Math.max(0.001, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;

    const next = stepCursorPhysics({
      current,
      target,
      motionPreset: prefs.motion,
      dtSeconds,
      reducedMotion,
    });

    current.x = next.x;
    current.y = next.y;
    current.vx = next.vx;
    current.vy = next.vy;
    current.diameter = next.diameter;
    current.vDiameter = next.vDiameter;

    let allMagneticSettled = true;
    magneticTrackers.forEach((tracker) => {
      const magNext = stepMagneticOffset({
        current: tracker.current,
        target: tracker.target,
        dtSeconds,
        reducedMotion,
      });
      tracker.current.x = magNext.x;
      tracker.current.y = magNext.y;
      if (!magNext.settled) {
        allMagneticSettled = false;
      }
    });

    renderFrame();

    if (!next.settled || !allMagneticSettled) {
      scheduleTick();
    }
  };

  /* ========================= */
  /* State & UI Sync Helpers   */
  /* ========================= */

  const syncHeroWords = () => {
    const labels = getActiveHeroWords(prefs.wordPair, prefs.theme);
    const isDark = prefs.theme === 'dark';

    const maxLen = Math.max(labels.primaryWord.length, labels.maskedWord.length);
    logoButton.style.setProperty('--hero-font-scale', String(computeHeroFontScale(maxLen)));

    logo.textContent = labels.primaryWord;
    logoMask.textContent = labels.maskedWord;
    logoButton.setAttribute('aria-pressed', String(isDark));
    logoButton.setAttribute('aria-label', labels.ariaLabel);

    themeToggleBtn.textContent = labels.toggleAction;
    themeToggleBtn.setAttribute('aria-pressed', String(isDark));

    wordPresetBtns.forEach((btn) => {
      const preset = WORD_PRESETS.find((item) => item.id === btn.dataset.wordPreset);
      const isActive =
        preset &&
        preset.base === prefs.wordPair.base &&
        preset.mask === prefs.wordPair.mask;
      btn.classList.toggle('is-active', Boolean(isActive));
      btn.setAttribute('aria-pressed', String(Boolean(isActive)));
    });

    if (baseWordInput && maskWordInput) {
      baseWordInput.value = prefs.wordPair.base;
      maskWordInput.value = prefs.wordPair.mask;
    }

    refreshRects();
    renderFrame();
  };

  const runInkFloodTransition = (origin, mutateDOM) => {
    const originX =
      typeof origin?.x === 'number' && Number.isFinite(origin.x)
        ? origin.x
        : window.innerWidth / 2;
    const originY =
      typeof origin?.y === 'number' && Number.isFinite(origin.y)
        ? origin.y
        : window.innerHeight / 2;

    const canViewTransition =
      typeof document.startViewTransition === 'function' && !reducedMotion;

    if (!canViewTransition) {
      mutateDOM();
      return;
    }

    if (activeViewTransition && typeof activeViewTransition.skipTransition === 'function') {
      try {
        activeViewTransition.skipTransition();
      } catch {
        // Ignore already-finished transitions.
      }
    }

    const maxRadius = computeMaxViewportRadius(
      originX,
      originY,
      window.innerWidth,
      window.innerHeight
    );

    const transition = document.startViewTransition(() => {
      mutateDOM();
    });
    activeViewTransition = transition;

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${originX.toFixed(1)}px ${originY.toFixed(1)}px)`,
              `circle(${maxRadius.toFixed(1)}px at ${originX.toFixed(1)}px ${originY.toFixed(1)}px)`,
            ],
          },
          {
            duration: 520,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // Fallback already applied inside startViewTransition callback.
      });

    transition.finished
      .catch(() => {})
      .finally(() => {
        if (activeViewTransition === transition) {
          activeViewTransition = null;
        }
      });
  };

  const applyThemeDOM = (nextTheme) => {
    prefs.theme = nextTheme;
    document.documentElement.setAttribute('data-theme', prefs.theme);
    syncHeroWords();
    syncCarouselUI();
    savePreferences(prefs);
  };

  const triggerInkFloodThemeToggle = (origin) => {
    const nextTheme = getNextTheme(prefs.theme);
    const toDark = nextTheme === 'dark';
    sound.playThemeFlood(toDark);
    announceStatus(`Switched to ${nextTheme} mode.`);
    runInkFloodTransition(origin, () => applyThemeDOM(nextTheme));
  };

  /* ========================= */
  /* Automatic Effect Carousel */
  /* ========================= */

  const initialMatchedScene = findMatchingCarouselSceneIndex(prefs);
  let carouselIndex = initialMatchedScene >= 0 ? initialMatchedScene : 0;
  let carouselTimerId = null;

  const shouldRunCarousel = () =>
    Boolean(prefs.carouselEnabled) &&
    !reducedMotion &&
    !document.hidden &&
    !projectModal?.open &&
    (!wordEditorForm || wordEditorForm.hidden);

  const syncCarouselUI = () => {
    if (carouselToggleBtn) {
      carouselToggleBtn.textContent = `Auto Carousel: ${prefs.carouselEnabled ? 'On' : 'Off'}`;
      carouselToggleBtn.classList.toggle('is-active', Boolean(prefs.carouselEnabled));
      carouselToggleBtn.setAttribute('aria-pressed', String(Boolean(prefs.carouselEnabled)));
    }

    carouselIntervalBtns.forEach((btn) => {
      const sec = Number(btn.dataset.carouselInterval);
      const active = sec === prefs.carouselIntervalSec;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (carouselSceneMeta) {
      const totalStr = String(CAROUSEL_SCENES.length).padStart(2, '0');
      const matched = findMatchingCarouselSceneIndex(prefs);
      if (matched >= 0) {
        carouselIndex = matched;
        const numStr = String(matched + 1).padStart(2, '0');
        carouselSceneMeta.textContent = `${numStr} / ${totalStr} · ${CAROUSEL_SCENES[matched].label}`;
      } else {
        const nextNum = String(getNextCarouselIndex(carouselIndex, 1) + 1).padStart(2, '0');
        carouselSceneMeta.textContent = prefs.carouselEnabled
          ? `Custom · Next ${nextNum} / ${totalStr}`
          : 'Custom effect';
      }
    }
  };

  const stopCarouselTimer = () => {
    if (carouselTimerId !== null) {
      window.clearTimeout(carouselTimerId);
      carouselTimerId = null;
    }
    if (carouselProgressBar) {
      carouselProgressBar.classList.remove('is-running');
    }
  };

  const restartCarouselTimer = () => {
    stopCarouselTimer();
    if (!shouldRunCarousel()) return;

    const durationSec = resolveCarouselIntervalSec(prefs.carouselIntervalSec);
    if (carouselProgressBar) {
      carouselProgressBar.style.setProperty('--carousel-duration', `${durationSec}s`);
      // Restart CSS animation from 0% cleanly once per interval cycle
      void carouselProgressBar.offsetWidth;
      carouselProgressBar.classList.add('is-running');
    }

    carouselTimerId = window.setTimeout(() => {
      carouselTimerId = null;
      if (!shouldRunCarousel()) {
        stopCarouselTimer();
        return;
      }
      stepCarousel(1, { isAutomatic: true });
    }, durationSec * 1000);
  };

  const getHeroCenterOrigin = () => {
    const rect = logoButton.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  };

  const stepCarousel = (delta, { isAutomatic = false } = {}) => {
    const nextIndex = getNextCarouselIndex(carouselIndex, delta, CAROUSEL_SCENES.length);
    const { index, scene, themeChanged, nextPrefs } = applyCarouselScene(prefs, nextIndex);
    carouselIndex = index;

    const commitScene = () => {
      prefs = nextPrefs;
      savePreferences(prefs);
      syncControlsUI();
    };

    if (themeChanged) {
      if (!isAutomatic) {
        sound.playThemeFlood(scene.theme === 'dark');
      }
      runInkFloodTransition(getHeroCenterOrigin(), commitScene);
    } else {
      if (!isAutomatic) {
        sound.playDetent();
      }
      commitScene();
    }

    if (!isAutomatic) {
      announceStatus(`Effect scene ${index + 1} of ${CAROUSEL_SCENES.length}: ${scene.label}.`);
    }

    restartCarouselTimer();
  };

  const syncControlsUI = () => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
    document.documentElement.setAttribute('data-palette', prefs.palette);

    motionBtns.forEach((btn) => {
      const active = btn.dataset.motion === prefs.motion;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    shapeBtns.forEach((btn) => {
      const active = btn.dataset.shape === prefs.lensShape;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    sizeBtns.forEach((btn) => {
      const active = btn.dataset.size === prefs.lensSize;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    paletteBtns.forEach((btn) => {
      const active = btn.dataset.paletteBtn === prefs.palette;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (magneticToggleBtn) {
      magneticToggleBtn.textContent = `Magnetic: ${prefs.magnetic ? 'On' : 'Off'}`;
      magneticToggleBtn.classList.toggle('is-active', prefs.magnetic);
      magneticToggleBtn.setAttribute('aria-pressed', String(prefs.magnetic));
    }

    if (soundToggleBtn) {
      soundToggleBtn.textContent = `Sound: ${prefs.soundEnabled ? 'On' : 'Off'}`;
      soundToggleBtn.classList.toggle('is-active', prefs.soundEnabled);
      soundToggleBtn.setAttribute('aria-pressed', String(prefs.soundEnabled));
    }

    syncHeroWords();
    syncCarouselUI();
    syncTargetDiameter();
    scheduleTick();
  };

  /* ========================= */
  /* Case Study Modal          */
  /* ========================= */

  const populateModal = (index) => {
    const total = SELECTED_WORKS.length;
    activeProjectIndex = ((index % total) + total) % total;
    const item = SELECTED_WORKS[activeProjectIndex];

    if (modalIndex) modalIndex.textContent = item.index;
    if (modalDiscipline) modalDiscipline.textContent = item.discipline;
    if (modalYear) modalYear.textContent = item.year;
    if (modalTitle) modalTitle.textContent = item.title;
    if (modalRole) modalRole.textContent = `Role: ${item.role}`;
    if (modalSummary) modalSummary.textContent = item.summary;
    if (modalChallenge) modalChallenge.textContent = item.challenge;
    if (modalMechanic) modalMechanic.textContent = item.mechanic;
    if (modalDeliverables) modalDeliverables.textContent = item.deliverables.join(' · ');
    if (modalOutcome) modalOutcome.textContent = item.outcome;
  };

  let isModalClosing = false;
  let modalCloseTimer = null;

  const cancelPendingModalClose = () => {
    if (modalCloseTimer !== null) {
      window.clearTimeout(modalCloseTimer);
      modalCloseTimer = null;
    }
    isModalClosing = false;
    projectModal?.classList.remove('is-closing');
  };

  const openProjectModal = (index, triggerEl) => {
    if (!projectModal) return;
    cancelPendingModalClose();
    lastModalTrigger = triggerEl || null;
    populateModal(index);
    sound.playDetent();
    resetAllMagneticTargets();
    document.body.classList.add('modal-open');

    if (projectModal.open && typeof projectModal.close === 'function') {
      projectModal.close();
    }

    if (typeof projectModal.showModal === 'function') {
      projectModal.showModal();
    } else {
      projectModal.setAttribute('open', '');
    }
    stopCarouselTimer();
    renderFrame();
    scheduleTick();
  };

  const finishModalClose = () => {
    cancelPendingModalClose();
    if (!projectModal || !projectModal.open) return;
    if (typeof projectModal.close === 'function') {
      projectModal.close();
    } else {
      projectModal.removeAttribute('open');
      handleModalClosed();
    }
  };

  const closeProjectModal = () => {
    if (!projectModal || !projectModal.open || isModalClosing) return;

    if (reducedMotion || typeof projectModal.close !== 'function') {
      finishModalClose();
      return;
    }

    isModalClosing = true;
    projectModal.classList.add('is-closing');

    const onAnimationEnd = (e) => {
      if (e.target !== projectModal || e.animationName !== 'modalCloseOut') return;
      projectModal.removeEventListener('animationend', onAnimationEnd);
      finishModalClose();
    };

    projectModal.addEventListener('animationend', onAnimationEnd);
    modalCloseTimer = window.setTimeout(() => {
      projectModal.removeEventListener('animationend', onAnimationEnd);
      finishModalClose();
    }, 240);
  };

  const handleModalClosed = () => {
    if (projectModal?.open) return;
    cancelPendingModalClose();
    document.body.classList.remove('modal-open');
    sound.playDetent();
    if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
      lastModalTrigger.focus();
    }
    refreshRects();
    if (cursorVisible) {
      current.x = target.x;
      current.y = target.y;
      current.vx = 0;
      current.vy = 0;
      const elUnderPointer = document.elementFromPoint(target.x, target.y);
      setCursorContext(elUnderPointer);
      syncTargetDiameter();
      current.diameter = target.diameter;
      current.vDiameter = 0;
    }
    renderFrame();
    scheduleTick();
    restartCarouselTimer();
  };

  /* ========================= */
  /* Pointer & Touch Mechanics */
  /* ========================= */

  const setCursorContext = (targetEl) => {
    const prevMode = cursorMode;
    const prevWork = activeWorkEntry;

    if (!targetEl || !(targetEl instanceof Element) || projectModal?.open) {
      cursorMode = projectModal?.open ? 'control' : 'idle';
      activeWorkEntry = null;
      resetAllMagneticTargets();
    } else {
      const heroEl = targetEl.closest('#logoButton');
      const workRowEl = targetEl.closest('.work-row');
      const controlEl = targetEl.closest('[data-cursor="control"]');

      if (heroEl) {
        cursorMode = 'hero';
        activeWorkEntry = null;
      } else if (workRowEl) {
        cursorMode = 'project';
        const idx = Number(workRowEl.dataset.projectIndex);
        activeWorkEntry = workRowEntries[idx] || null;
      } else if (controlEl) {
        cursorMode = 'control';
        activeWorkEntry = null;
      } else {
        cursorMode = 'idle';
        activeWorkEntry = null;
      }
    }

    const enteredMasked =
      (cursorMode === 'hero' && prevMode !== 'hero') ||
      (cursorMode === 'project' && activeWorkEntry && activeWorkEntry !== prevWork);

    if (enteredMasked) {
      sound.playMaskEnter();
    }

    if (cursorMode !== prevMode || activeWorkEntry !== prevWork) {
      syncTargetDiameter();
      scheduleTick();
    }
  };

  const updatePointerTarget = (clientX, clientY, targetEl, { snapIfHidden = true } = {}) => {
    target.x = clientX;
    target.y = clientY;

    const modalOpen = Boolean(projectModal?.open);
    if ((!cursorVisible || modalOpen) && snapIfHidden) {
      current.x = clientX;
      current.y = clientY;
      current.vx = 0;
      current.vy = 0;
      syncTargetDiameter();
      current.diameter = target.diameter;
      current.vDiameter = 0;
    }

    cursorVisible = true;
    if (!modalOpen) {
      updateMagneticTargets(clientX, clientY, targetEl);
    }
    scheduleTick();
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') {
        if (!isTouchScrubbing) return;
        const dist = Math.hypot(e.clientX - touchStartX, e.clientY - touchStartY);
        if (dist > TOUCH_DRAG_THRESHOLD_PX) {
          touchMoved = true;
        }
        const elUnderFinger = document.elementFromPoint(e.clientX, e.clientY);
        setCursorContext(elUnderFinger);
        updatePointerTarget(e.clientX, e.clientY, elUnderFinger);
        return;
      }

      if (!cursorVisible && e.clientX === 0 && e.clientY === 0) {
        return;
      }

      document.body.classList.add('has-custom-cursor');
      setCursorContext(e.target);
      updatePointerTarget(e.clientX, e.clientY, e.target);
    },
    { passive: true }
  );

  document.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    cursorVisible = false;
    activeWorkEntry = null;
    resetAllMagneticTargets();
    scheduleTick();
  });

  window.addEventListener('blur', () => {
    cursorVisible = false;
    isTouchScrubbing = false;
    activeWorkEntry = null;
    resetAllMagneticTargets();
    scheduleTick();
  });

  const startTouchScrub = (e, originEl) => {
    if (e.pointerType !== 'touch') return;
    isTouchScrubbing = true;
    touchMoved = false;
    touchStartX = e.clientX;
    touchStartY = e.clientY;
    refreshRects();
    setCursorContext(originEl);
    updatePointerTarget(e.clientX, e.clientY, originEl);
  };

  logoButton.addEventListener('pointerdown', (e) => startTouchScrub(e, logoButton));

  workRowEntries.forEach((entry) => {
    entry.rowEl.addEventListener('pointerdown', (e) => startTouchScrub(e, entry.rowEl));
  });

  const endTouchScrub = (e) => {
    if (e.pointerType !== 'touch' || !isTouchScrubbing) return;
    isTouchScrubbing = false;
    cursorVisible = false;
    setCursorContext(null);
    scheduleTick();
  };

  window.addEventListener('pointerup', endTouchScrub);
  window.addEventListener('pointercancel', endTouchScrub);

  /* ========================= */
  /* Controls & Interactions   */
  /* ========================= */

  logoButton.addEventListener('click', (e) => {
    if (touchMoved) {
      touchMoved = false;
      return;
    }
    const isKeyboardClick = e.detail === 0;
    const rect = logoButton.getBoundingClientRect();
    const origin = isKeyboardClick
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: e.clientX, y: e.clientY };

    triggerInkFloodThemeToggle(origin);
    restartCarouselTimer();
  });

  themeToggleBtn.addEventListener('click', (e) => {
    const isKeyboardClick = e.detail === 0;
    const rect = themeToggleBtn.getBoundingClientRect();
    const origin = isKeyboardClick
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: e.clientX, y: e.clientY };

    triggerInkFloodThemeToggle(origin);
    restartCarouselTimer();
  });

  wordPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = WORD_PRESETS.find((item) => item.id === btn.dataset.wordPreset);
      if (!preset) return;
      prefs.wordPair = { base: preset.base, mask: preset.mask };
      if (wordEditorError) wordEditorError.hidden = true;
      savePreferences(prefs);
      sound.playDetent();
      syncHeroWords();
      syncCarouselUI();
      restartCarouselTimer();
      announceStatus(`Word pair set to ${preset.base} and ${preset.mask}.`);
    });
  });

  if (editWordsToggle && wordEditorForm) {
    editWordsToggle.addEventListener('click', () => {
      const nextExpanded = editWordsToggle.getAttribute('aria-expanded') !== 'true';
      editWordsToggle.setAttribute('aria-expanded', String(nextExpanded));
      wordEditorForm.hidden = !nextExpanded;
      sound.playDetent();
      if (nextExpanded && baseWordInput) {
        baseWordInput.focus();
      }
      refreshRects();
      restartCarouselTimer();
    });

    wordEditorForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const result = validateWordPair(baseWordInput?.value, maskWordInput?.value);
      if (!result.valid) {
        if (wordEditorError) {
          wordEditorError.textContent = result.error;
          wordEditorError.hidden = false;
        }
        return;
      }

      if (wordEditorError) {
        wordEditorError.textContent = '';
        wordEditorError.hidden = true;
      }

      prefs.wordPair = { base: result.base, mask: result.mask };
      savePreferences(prefs);
      sound.playDetent();
      syncHeroWords();
      syncCarouselUI();
      announceStatus(`Custom words applied: ${result.base} and ${result.mask}.`);
    });
  }

  motionBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMotion = btn.dataset.motion;
      if (!MOTION_PRESETS[nextMotion]) return;
      prefs.motion = nextMotion;
      savePreferences(prefs);
      sound.playDetent();
      syncControlsUI();
      restartCarouselTimer();
    });
  });

  shapeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextShape = btn.dataset.shape;
      if (!LENS_SHAPES[nextShape]) return;
      prefs.lensShape = nextShape;
      savePreferences(prefs);
      sound.playDetent();
      syncControlsUI();
      restartCarouselTimer();
    });
  });

  sizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextSize = btn.dataset.size;
      if (!SIZE_PRESETS[nextSize]) return;
      prefs.lensSize = nextSize;
      savePreferences(prefs);
      sound.playDetent();
      syncControlsUI();
      restartCarouselTimer();
    });
  });

  paletteBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextPalette = btn.dataset.paletteBtn;
      if (!PALETTES[nextPalette]) return;
      prefs.palette = nextPalette;
      savePreferences(prefs);
      sound.playDetent();
      syncControlsUI();
      restartCarouselTimer();
    });
  });

  magneticToggleBtn?.addEventListener('click', () => {
    prefs.magnetic = !prefs.magnetic;
    if (!prefs.magnetic) {
      resetAllMagneticTargets();
    }
    savePreferences(prefs);
    sound.playDetent();
    syncControlsUI();
    announceStatus(`Magnetic pull ${prefs.magnetic ? 'enabled' : 'disabled'}.`);
  });

  soundToggleBtn?.addEventListener('click', () => {
    prefs.soundEnabled = !prefs.soundEnabled;
    sound.setEnabled(prefs.soundEnabled, { announce: prefs.soundEnabled });
    savePreferences(prefs);
    syncControlsUI();
    announceStatus(`Sound feedback ${prefs.soundEnabled ? 'enabled' : 'disabled'}.`);
  });

  const toggleCarousel = () => {
    prefs.carouselEnabled = !prefs.carouselEnabled;
    savePreferences(prefs);
    sound.playDetent();
    syncCarouselUI();
    restartCarouselTimer();
    announceStatus(`Auto carousel ${prefs.carouselEnabled ? 'started' : 'paused'}.`);
  };

  carouselToggleBtn?.addEventListener('click', toggleCarousel);

  carouselIntervalBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextSec = resolveCarouselIntervalSec(btn.dataset.carouselInterval);
      prefs.carouselIntervalSec = nextSec;
      savePreferences(prefs);
      sound.playDetent();
      syncCarouselUI();
      restartCarouselTimer();
      announceStatus(`Carousel timer set to ${nextSec} seconds.`);
    });
  });

  carouselPrevBtn?.addEventListener('click', () => stepCarousel(-1));
  carouselNextBtn?.addEventListener('click', () => stepCarousel(1));

  resetDefaultsBtn?.addEventListener('click', () => {
    clearPreferences();
    prefs = {
      ...DEFAULT_PREFERENCES,
      wordPair: { ...DEFAULT_PREFERENCES.wordPair },
      carouselEnabled: reducedMotion ? false : DEFAULT_PREFERENCES.carouselEnabled,
    };
    carouselIndex = 0;
    sound.setEnabled(false, { announce: false });
    if (wordEditorError) wordEditorError.hidden = true;
    resetAllMagneticTargets();
    syncControlsUI();
    restartCarouselTimer();
    announceStatus('Studio settings reset to defaults.');
  });

  workRowEntries.forEach((entry) => {
    entry.rowEl.addEventListener('click', () => {
      if (touchMoved) {
        touchMoved = false;
        return;
      }
      openProjectModal(entry.index, entry.rowEl);
    });
  });

  modalCloseBtn?.addEventListener('click', closeProjectModal);
  modalPrevBtn?.addEventListener('click', () => {
    sound.playDetent();
    populateModal(activeProjectIndex - 1);
  });
  modalNextBtn?.addEventListener('click', () => {
    sound.playDetent();
    populateModal(activeProjectIndex + 1);
  });

  projectModal?.addEventListener('click', (e) => {
    if (e.target === projectModal) {
      closeProjectModal();
    }
  });

  projectModal?.addEventListener('cancel', (e) => {
    if (reducedMotion) return;
    e.preventDefault();
    closeProjectModal();
  });

  projectModal?.addEventListener('close', handleModalClosed);

  /* ========================= */
  /* Keyboard Shortcuts        */
  /* ========================= */

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (projectModal?.open) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        sound.playDetent();
        populateModal(activeProjectIndex + 1);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        sound.playDetent();
        populateModal(activeProjectIndex - 1);
        return;
      }
    }

    const key = e.key.toLowerCase();
    if (key === 't') {
      e.preventDefault();
      triggerInkFloodThemeToggle({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
      restartCarouselTimer();
    } else if (key === 'm') {
      e.preventDefault();
      prefs.magnetic = !prefs.magnetic;
      if (!prefs.magnetic) resetAllMagneticTargets();
      savePreferences(prefs);
      sound.playDetent();
      syncControlsUI();
      announceStatus(`Magnetic pull ${prefs.magnetic ? 'enabled' : 'disabled'}.`);
    } else if (key === 's') {
      e.preventDefault();
      prefs.soundEnabled = !prefs.soundEnabled;
      sound.setEnabled(prefs.soundEnabled, { announce: prefs.soundEnabled });
      savePreferences(prefs);
      syncControlsUI();
      announceStatus(`Sound feedback ${prefs.soundEnabled ? 'enabled' : 'disabled'}.`);
    } else if (key === 'c') {
      e.preventDefault();
      toggleCarousel();
    }
  });

  /* ========================= */
  /* Viewport & Media Sync     */
  /* ========================= */

  const updateHintForPointer = () => {
    if (!stageHint) return;
    const isCoarse = coarsePointerQuery.matches;
    const first = isCoarse
      ? 'Drag across the word to reveal the contrast'
      : 'Glide across the word to reveal the contrast';
    const second = isCoarse
      ? 'Tap for ink-flood theme flip'
      : 'Click or press T for ink-flood theme flip';

    stageHint.replaceChildren(
      createTextSpan('', first),
      createTextSpan('inline-sep', '·', { ariaHidden: true }),
      createTextSpan('', second)
    );
  };

  const handleLayoutChange = () => {
    refreshRects();
    syncTargetDiameter();
    renderFrame();
  };

  window.addEventListener('resize', handleLayoutChange);
  window.addEventListener('scroll', refreshRects, { passive: true });
  document.addEventListener('visibilitychange', restartCarouselTimer);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(handleLayoutChange);
  }

  reducedMotionQuery.addEventListener('change', (e) => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      resetAllMagneticTargets();
    }
    restartCarouselTimer();
    scheduleTick();
  });

  coarsePointerQuery.addEventListener('change', updateHintForPointer);

  /* ========================= */
  /* Initial Sync              */
  /* ========================= */

  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    const liveCanonical = `${window.location.origin}${window.location.pathname}`;
    const canonicalEl = document.querySelector('#canonicalLink');
    const ogUrlEl = document.querySelector('#ogUrlMeta');
    if (canonicalEl) canonicalEl.setAttribute('href', liveCanonical);
    if (ogUrlEl) ogUrlEl.setAttribute('content', liveCanonical);
  }

  updateHintForPointer();
  syncControlsUI();
  refreshRects();
  renderFrame();
  restartCarouselTimer();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}