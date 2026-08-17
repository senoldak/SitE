# Site Palette & Font Inspector Ultra

[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](https://opensource.org/licenses/MIT)
[![Manifest V3](https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-blue.svg)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![Vanilla JS](https://img.shields.io/badge/Vanilla-JS%20%7C%20Zero%20Dependencies-brightgreen.svg)]()

> A professional, all-in-one Chrome extension to extract color palettes, CSS gradients, box shadows, typography hierarchies, test WCAG accessibility contrast, simulate dark mode, inspect elements in real-time, and export design tokens into Figma, Tailwind, CSS, and SCSS.

---

## Key Features

### 1. Comprehensive Color Extraction & Live Theme Replacer
- Automatically scans computed styles, CSS backgrounds, text, borders, and SVG fill/strokes.
- Sorts colors by frequency of use.
- Displays values in **HEX**, **RGB**, and **HSL** formats with 1-click clipboard copy.
- **Live Color Replacer:** Pick any color on the page and swap it in real-time across the live DOM without refreshing, with an instant "Reset" control.
- **Native EyeDropper:** Pick any pixel directly from screens, images, or canvas elements.

### 2. Typography & Type Scale Visualizer
- Identifies all active font families, weights (`font-weight`), and sizes.
- **Google Fonts Integration:** Generates 1-click ready-to-use `<link>` and `@import` embed snippets for identified fonts.
- **Type Scale Visualizer:** Displays the typography size hierarchy scale (headings to captions) in real-time.
- Editable live font preview box.

### 3. Live Hover Inspector HUD
- Hover over any element on the page to display an interactive glassmorphic head-up display (HUD) with font family, size, weight, line-height, text color, and background color.
- **Global Keyboard Shortcut:** Toggle the inspector on any webpage using `Alt + Shift + I` (configurable via `chrome://extensions/shortcuts`).
- Click any element to copy its complete CSS snippet; press `Esc` to exit.

### 4. WCAG 2.1 Color Contrast Checker
- Calculates contrast ratios between text and background colors according to the W3C WCAG 2.1 specification.
- Tags combinations with **AAA (Optimal)**, **AA (Passed)**, or **FAIL** badges.

### 5. CSS Gradients, Box Shadows & Image Palettes
- Extracts `linear-gradient` and `radial-gradient` background definitions.
- Detects `box-shadow` depth layers.
- Samples HTML5 Canvas image pixels from `<img>` elements to extract dominant color swatches.

### 6. Shareable PNG Design Card Generator
- Click the camera icon button in the header to generate an 800x480 resolution PNG design swatch card featuring the site's palette, typography, and site metadata—perfect for portfolios, design reviews, or social media.

### 7. Dark Mode Simulation
- Toggle to test and preview light-themed websites in an inverted dark-mode simulation filter.

### 8. Favorites & Local History
- Bookmark and save complete color palettes directly to Chrome local storage (`chrome.storage.local`).

### 9. Multi-Format Design Token Export
Export your palette and font definitions instantly into:
- **Figma Tokens JSON**
- **Tailwind CSS (`tailwind.config.js`)**
- **CSS Variables (`:root { ... }`)**
- **SCSS Variables**
- **Standard JSON**

---

## Installation & Getting Started

Site Palette & Font Inspector Ultra is built with pure Vanilla JavaScript and requires **zero external build steps or npm installations**.

1. Clone or download this repository:
   ```bash
   git clone https://github.com/your-username/site-palette-font-inspector.git
   ```
2. Open **Google Chrome** and navigate to:
   ```text
   chrome://extensions
   ```
3. Enable **Developer mode** using the toggle in the top-right corner.
4. Click **Load unpacked** in the top-left corner.
5. Select the project root folder.
6. Pin the extension icon to your Chrome toolbar and enjoy!

---

## Repository Structure

```
├── manifest.json                  # Chrome Extension Manifest V3 configuration
├── _locales/                      # Internationalization (English & Turkish)
│   ├── en/messages.json
│   └── tr/messages.json
├── icons/                         # Extension icons (16x16, 48x48, 128x128)
│   ├── generate_icons.js
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── popup/                         # Extension popup interface
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── content_scripts/               # DOM analysis and live inspector engine
│   ├── analyzer.js                # Color, font, gradient, shadow, WCAG scanner
│   ├── inspector.js               # Real-time hover inspector HUD
│   └── inspector.css              # Glassmorphic HUD overlay styles
├── background/
│   └── service_worker.js          # Background service worker & shortcut router
├── LICENSE                        # MIT License
└── README.md                      # Documentation
```

---

## Keyboard Shortcuts

| Shortcut | Description |
| :--- | :--- |
| `Alt + Shift + I` | Toggle Live Hover Inspector on active tab |
| `Escape` | Close Live Hover Inspector on page |

*Shortcuts can be customized anytime in Chrome at `chrome://extensions/shortcuts`.*

---

## Security & Privacy

- **100% Client-Side:** All analysis occurs locally within the browser tab.
- **No External Network Calls:** No telemetry, tracking, or remote dependencies.
- **Minimal Permissions:** Utilizes only `activeTab`, `scripting`, and `storage`.

---

## License

This project is licensed under the [MIT License](LICENSE).
