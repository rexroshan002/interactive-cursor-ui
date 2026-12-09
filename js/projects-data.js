export const SELECTED_WORKS = [
  {
    id: 'kinetic-type-engine',
    index: '01',
    title: 'Kinetic Type Engine',
    maskedTagline: 'SPRING-DRIVEN OPTICAL MASKING · 120FPS COMPOSITOR',
    discipline: 'Motion Systems',
    year: '2026',
    role: 'Design Engineer',
    summary:
      'A zero-dependency optical typography showcase coupling damped spring pointer physics with pixel-locked CSS clip-path layers for crisp contrast inversion.',
    challenge:
      'Traditional custom cursors desynchronize from masked text overlays during rapid pointer velocity or size transitions, creating visible sub-pixel halos and layout thrashing.',
    mechanic:
      'Unified a single semi-implicit Euler spring solver with a 1px anti-aliasing clip-path inset and idle requestAnimationFrame sleep so the pointer and mask lock together across 60Hz and 120Hz displays.',
    deliverables: ['Spring Physics Engine', 'Multi-Shape Clip-Path Sync', 'Accessible Theme Polarity'],
    outcome: 'Sub-millisecond per-frame updates with zero layout reflows and full WCAG AA legibility across light and dark modes.',
  },
  {
    id: 'aperture-optics-lab',
    index: '02',
    title: 'Aperture Optics Lab',
    maskedTagline: 'VARIABLE LENS GEOMETRY · ZERO-FILTER PIPELINE',
    discipline: 'Creative Coding',
    year: '2025',
    role: 'Interaction Developer',
    summary:
      'An interactive editorial monograph exploring circular, squircle, and vertical curtain apertures across stark Swiss typographic compositions.',
    challenge:
      'Heavy SVG displacement filters and WebGL text mirrors routinely drop frames in Safari and break native screen-reader semantics and crisp subpixel font rendering.',
    mechanic:
      'Replaced raster filter pipelines with pure mathematical CSS inset() and circle() geometry calculated from cached bounding boxes, keeping native DOM text crisp and selectable.',
    deliverables: ['Aperture Geometry Spec', 'Touch Scrubbing Fallback', 'Reduced-Motion Architecture'],
    outcome: 'Consistent 60fps performance across desktop and mobile Safari, Chrome, and Firefox without GPU shader overhead.',
  },
  {
    id: 'swiss-grid-monograph',
    index: '03',
    title: 'Swiss Grid Monograph',
    maskedTagline: 'ASYMMETRIC TYPE HIERARCHY · DUAL-POLARITY TOKENS',
    discipline: 'Editorial Web',
    year: '2025',
    role: 'Frontend Architect',
    summary:
      'A digital exhibition catalog pairing condensed architectural grotesques with expressive editorial serifs and calibrated duotone surface tokens.',
    challenge:
      'Dual-theme editorial websites frequently suffer from spindly light-on-dark typography, muddy muted captions, and jarring full-page color flashes on theme switch.',
    mechanic:
      'Authored a semantic token matrix with optical dark-mode letter-spacing compensation and a radial View Transitions ink-flood originating from the user’s exact click point.',
    deliverables: ['Semantic Duotone Matrix', 'Radial View Transitions', 'Editorial Grid System'],
    outcome: 'Verified 4.5:1+ body contrast across four curated editorial palettes in both light and dark polarities.',
  },
  {
    id: 'tactile-audio-console',
    index: '04',
    title: 'Tactile Audio Console',
    maskedTagline: 'SYNTHESIZED MICRO-DETENTS · ZERO AUDIO ASSETS',
    discipline: 'Web Audio UI',
    year: '2024',
    role: 'Creative Technologist',
    summary:
      'An opt-in Web Audio interaction kit generating subtle mechanical detents, mask-entry ticks, and polarity sweep tones directly in the browser.',
    challenge:
      'Pre-recorded UI sound packs add network latency, clip awkwardly under fast interaction, and violate browser autoplay expectations if triggered uninvited.',
    mechanic:
      'Built an envelope-shaped oscillator synthesizer gated behind an explicit Sound toggle, applying short attack/decay curves and interaction throttling to keep feedback subtle and crisp.',
    deliverables: ['Web Audio Synth Module', 'Gesture-Gated Unlock', 'Rate-Limited Hover Ticks'],
    outcome: '0 KB external audio payload with instant sub-5ms response time and respectful opt-in defaults.',
  },
  {
    id: 'monochrome-design-system',
    index: '05',
    title: 'Monochrome Design System',
    maskedTagline: 'MAGNETIC AFFORDANCES · KEYBOARD-FIRST CONTROLS',
    discipline: 'Design Engineering',
    year: '2024',
    role: 'Lead UI Engineer',
    summary:
      'A minimalist interactive component library balancing playful magnetic pointer pull with disciplined keyboard navigation and screen-reader clarity.',
    challenge:
      'Oversized creative cursors often obscure small control labels, trap keyboard users without focus rings, or duplicate hidden animation layers in accessibility trees.',
    mechanic:
      'Engineered context-aware cursor morphing that contracts into a delicate hairline ring over UI controls while marking every visual mask clone aria-hidden and preserving native focus management.',
    deliverables: ['Context-Aware Cursor Spec', 'Native Dialog Navigation', 'Keyboard Shortcut Map'],
    outcome: 'Full keyboard operability, clean accessibility tree output, and zero-obstruction interactive controls.',
  },
];
