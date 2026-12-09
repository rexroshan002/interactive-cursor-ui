<div align="center">

<a href="https://rexroshan.github.io/interactive-cursor-ui/">
  <img src="assets/og-card.jpg" alt="Rex Roshan — Interactive Cursor Studio with inverted LIGHT/DARK optical clip-path aperture" width="100%" />
</a>

# Interactive Cursor UI — Optical Motion Portfolio

**Framer-grade spring physics, multi-shape CSS `clip-path` masking, radial ink-flood theme wipes, and an automatic effect carousel—built in zero-dependency vanilla HTML, CSS, and ES Modules.**

[![Deploy to GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Ready-09090b?style=flat-square&logo=github)](https://rexroshan.github.io/interactive-cursor-ui/)
[![Zero Dependencies](https://img.shields.io/badge/Runtime%20Dependencies-0-1637a6?style=flat-square)](#why-vanilla-vs-framer)
[![Motion Engine](https://img.shields.io/badge/Physics-Euler%20Spring-b42318?style=flat-square)](#architecture--optical-engine)
[![SEO / GEO / AEO](https://img.shields.io/badge/Discoverability-SEO%20%C2%B7%20GEO%20%C2%B7%20AEO-1c2b14?style=flat-square)](#seo-geo--aeo-architecture)
[![Accessibility](https://img.shields.io/badge/Accessibility-WCAG%20AA%20%2B%20Reduced%20Motion-09090b?style=flat-square)](#interactive-controls--shortcuts)

[Live Demo (GitHub Pages)](https://rexroshan.github.io/interactive-cursor-ui/) · [Explore Studio Controls](#interactive-controls--shortcuts) · [Framer Comparison](#why-vanilla-vs-framer) · [Deploy Your Own](#deploy-to-github-pages-in-60-seconds) · [LLMs Reference](llms.txt)

</div>

---

## Quick Navigation

- [What Makes This Stand Out](#what-makes-this-stand-out)
- [Why Vanilla vs. Framer](#why-vanilla-vs-framer)
- [Interactive Controls & Shortcuts](#interactive-controls--shortcuts)
- [Architecture & Optical Engine](#architecture--optical-engine)
- [SEO, GEO & AEO Architecture](#seo-geo--aeo-architecture)
- [Deploy to GitHub Pages in 60 Seconds](#deploy-to-github-pages-in-60-seconds)
- [Local Development & Unit Tests](#local-development--unit-tests)

---

## What Makes This Stand Out

| Capability | What You Experience |
| :--- | :--- |
| **Pixel-Locked Optical Masking** | Glide across the giant hero wordmark or any Selected Works row to invert typography through a **Circle**, **Squircle**, or **Curtain** aperture with a 1px anti-aliasing inset—zero rim halos across 60Hz–120Hz displays. |
| **Damped Spring & Magnetic Pull** | Unified semi-implicit Euler spring physics (`k = 260, c = 21`) with frame-locked magnetic pull on interactive targets and automatic `requestAnimationFrame` idle sleep. |
| **Radial Ink-Flood Theme Wipe** | Click the wordmark or press `T` to launch a circular `document.startViewTransition` ink-flood directly from your pointer coordinates. |
| **Automatic Effect Carousel** | Cycles through 6 curated Swiss duotone scenes (`3s` / `5s` / `8s` / `12s`) with a hairline progress bar and automatic pause while reading case studies or editing custom words. |
| **Spring Case Study Modal** | Native `<dialog>` Top Layer breakdowns entering with a physically sampled CSS `linear()` damped spring (`7.3%` overshoot), `10px` backdrop blur, and automatic native cursor restoration. |
| **Zero-Asset Web Audio Feedback** | Opt-in procedural Web Audio API clicks, mask-entry tones, and polarity sweeps—zero external audio files. |

---

## Why Vanilla vs. Framer

Creative portfolios built with **Framer** popularized fluid spring cursors, masked typography, and tactile modal entrances. This project delivers that same visual craft using **native web standards alone**:

| Feature | Framer Website | Interactive Cursor UI (This Repo) |
| :--- | :--- | :--- |
| **Spring Physics** | Framer Motion React runtime | Pure semi-implicit Euler spring (`js/cursor-math.js`) |
| **Custom Cursor Text Inversion** | Blend modes / React overrides | 1px-inset CSS `clip-path` synchronized per frame |
| **Radial Theme Ink-Flood** | Custom code component | Native View Transitions API (`::view-transition-new(root)`) |
| **Modal Spring Entrance** | Framer Motion variants | Native `<dialog>` + CSS `linear()` spring curve + backdrop blur |
| **Hosting & Cost** | Platform subscription | Free static **GitHub Pages**, 100% source ownership |
| **Client JS Runtime** | React + Framer bundle | **0 KB external runtime dependencies** |

---

## Interactive Controls & Shortcuts

<details open>
<summary><strong>Keyboard Shortcuts & Studio Dock Cheat Sheet</strong> (click to collapse)</summary>

<br />

| Shortcut / Control | Action |
| :--- | :--- |
| <kbd>T</kbd> or Click Wordmark | Radial ink-flood Light / Dark polarity flip from pointer origin |
| <kbd>M</kbd> | Toggle magnetic pull on the hero wordmark and primary CTA |
| <kbd>S</kbd> | Toggle opt-in procedural Web Audio tactile sound feedback |
| <kbd>C</kbd> | Start / Pause the Automatic Effect Carousel (`3s`, `5s`, `8s`, `12s`) |
| <kbd>←</kbd> / <kbd>→</kbd> (in modal) | Step through the 5 Selected Works case studies |
| <kbd>Esc</kbd> | Smoothly animate-close the active case study modal & restore lens |
| **Edit words** | Type any custom Base / Masked word pair (up to 12 chars with auto-scaling) |
| **Duotone Palettes** | Switch between `Monochrome`, `Cobalt`, `Vermilion`, and `Acid` (all WCAG AA) |

</details>

<details>
<summary><strong>Curated Auto-Carousel Scenes (01 – 06)</strong></summary>

<br />

| # | Scene Name | Theme & Palette | Lens Shape & Size | Motion | Word Pair |
| :---: | :--- | :--- | :--- | :--- | :--- |
| `01` | **Swiss Aperture** | Light · Monochrome | Circle · Standard | Spring | `LIGHT / DARK` |
| `02` | **Cobalt Squircle** | Light · Cobalt | Squircle · Oversized | Smooth | `FORM / VOID` |
| `03` | **Vermilion Curtain** | Dark · Vermilion | Curtain · Standard | Spring | `NOISE / SIGNAL` |
| `04` | **Acid Optics** | Dark · Acid | Circle · Compact | Instant | `STILL / MOTION` |
| `05` | **Obsidian Curtain** | Dark · Monochrome | Curtain · Oversized | Spring | `LIGHT / DARK` |
| `06` | **Cobalt Studio** | Dark · Cobalt | Squircle · Standard | Spring | `FORM / VOID` |

</details>

---

## Architecture & Optical Engine

<details>
<summary><strong>Project File Map & Pure Math Module Breakdown</strong></summary>

```text
interactive-cursor-ui/
├── .github/workflows/
│   └── deploy-pages.yml      # Automated test + canonical SEO build + GitHub Pages deploy
├── assets/
│   └── og-card.jpg           # 16:9 Swiss monochrome OpenGraph / Twitter social card
├── css/
│   └── style.css             # Tokens, 4 duotone palettes, spring modal & carousel styles
├── js/
│   ├── cursor-math.js        # Pure DOM-free physics, clip-path, magnetic & carousel math
│   ├── cursor-math.test.js   # 13 deterministic unit tests (node:test)
│   ├── projects-data.js      # 5 Selected Works case study datasets
│   ├── sound-engine.js       # Zero-asset Web Audio API micro-sound synthesizer
│   └── main.js               # Unified rAF loop, pointer/touch scrub, View Transitions & modal
├── scripts/
│   ├── pages-utils.mjs       # Canonical URL normalizer & static SEO rewriter
│   ├── pages-utils.test.mjs  # Unit tests for GitHub Pages URL resolution
│   └── prepare-pages.mjs     # Produces clean dist-pages/ artifact for GitHub Pages
├── index.html                # Semantic HTML5 + JSON-LD @graph + OpenGraph + AEO FAQ
├── 404.html                  # Branded GitHub Pages fallback route
├── robots.txt                # Search + AI crawler allowances (Google, OAI, Claude, Perplexity)
├── sitemap.xml               # XML sitemap for indexing
├── llms.txt                  # Concise GEO manifest for AI search & coding agents
├── llms-full.txt             # Extended GEO technical specification & Framer comparison
├── site.webmanifest          # Web app metadata manifest
├── .nojekyll                 # Direct static serving on GitHub Pages
└── server.js                 # Hardened Express static server for local development
```

</details>

---

## SEO, GEO & AEO Architecture

<details>
<summary><strong>How Search Engines & AI Answer Engines Index This Portfolio</strong></summary>

<br />

- **Technical SEO**: Semantic single `<h1>`, 56-character branded `<title>`, 160-character meta description, dynamic + build-time canonical `<link rel="canonical">`, `robots.txt`, `sitemap.xml`, `404.html`, `site.webmanifest`, and a custom Swiss `og-card.jpg` for OpenGraph and `summary_large_image` Twitter/X cards.
- **GEO (Generative Engine Optimization)**: Ships both [`llms.txt`](llms.txt) and [`llms-full.txt`](llms-full.txt) and explicitly welcomes `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `PerplexityBot`, and `Google-Extended` so AI search engines cite accurate architecture and Framer-comparison facts.
- **AEO (Answer Engine Optimization)**: Embeds a rich Schema.org JSON-LD `@graph` (`WebSite`, `WebApplication`, `Person`, `ItemList` of 5 `CreativeWork` studies, and `FAQPage`) mirrored by a visible, accessible **Architecture & FAQ** accordion section on the page.

</details>

---

## Deploy to GitHub Pages in 60 Seconds

- [ ] Push this repository to GitHub (default branch `main`).
- [ ] Open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
- [ ] Push any commit (or run **Actions → Deploy to GitHub Pages → Run workflow**).
- [ ] The workflow automatically runs `npm run lint`, `npm test`, injects your live GitHub Pages (or custom domain) URL into `index.html`, `robots.txt`, `sitemap.xml`, `llms.txt`, and `llms-full.txt`, and publishes `./dist-pages`.

<details>
<summary><strong>Test the GitHub Pages Production Bundle Locally</strong></summary>

```bash
SITE_URL="https://yourusername.github.io/interactive-cursor-ui/" npm run build:pages
```

</details>

---

## Local Development & Unit Tests

```bash
# 1. Install dev/server dependency (Express static server)
npm install

# 2. Start local server on http://localhost:3000
npm run dev

# 3. Run syntax lint and all unit tests
npm run lint
npm test
```

---

<div align="center">

Built by **Rex Roshan** · Frontend Developer focused on UI interaction, optical typography, and frame-accurate motion systems.

</div>
