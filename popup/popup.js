/**
 * Site Palette & Font Inspector v3.0 Ultra - Popup Controller
 * Clean, modern, emoji-free UI with SVG icons & ultra-sleek scrollbars.
 */

let pageData = {
  colors: [],
  imageColors: [],
  fonts: [],
  gradients: [],
  shadows: [],
  typeScale: [],
  contrastPairs: [],
  externalFonts: [],
  title: '',
  url: ''
};

let currentFormat = 'HEX';
let isInspectorActive = false;
let isDarkModeActive = false;
let editingOriginalHex = null;

// DOM Elements
const pageTitleEl = document.getElementById('pageTitle');
const colorsCountEl = document.getElementById('colorsCount');
const fontsCountEl = document.getElementById('fontsCount');
const loadingView = document.getElementById('loadingView');
const colorsGrid = document.getElementById('colorsGrid');
const imageColorsGrid = document.getElementById('imageColorsGrid');
const imageColorsSection = document.getElementById('imageColorsSection');
const fontsList = document.getElementById('fontsList');
const fontPreviewInput = document.getElementById('fontPreviewInput');
const gradientsList = document.getElementById('gradientsList');
const shadowsList = document.getElementById('shadowsList');
const typeScaleList = document.getElementById('typeScaleList');
const contrastList = document.getElementById('contrastList');
const savedPalettesList = document.getElementById('savedPalettesList');
const exportFormatSelect = document.getElementById('exportFormat');
const exportCodeOutput = document.getElementById('exportCodeOutput');
const copyExportBtn = document.getElementById('copyExportBtn');
const downloadExportBtn = document.getElementById('downloadExportBtn');
const inspectBtn = document.getElementById('inspectBtn');
const eyedropperBtn = document.getElementById('eyedropperBtn');
const savePaletteBtn = document.getElementById('savePaletteBtn');
const clearSavedBtn = document.getElementById('clearSavedBtn');
const generateCardBtn = document.getElementById('generateCardBtn');
const darkModeSimBtn = document.getElementById('darkModeSimBtn');
const refreshBtn = document.getElementById('refreshBtn');
const liveColorPicker = document.getElementById('liveColorPicker');
const replacerNotice = document.getElementById('replacerNotice');
const resetColorsBtn = document.getElementById('resetColorsBtn');
const cardCanvas = document.getElementById('cardCanvas');
const toastEl = document.getElementById('toast');

// Notification Toast
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  setTimeout(() => {
    toastEl.classList.remove('show');
  }, 1800);
}

// Copy Helper
function copyText(text, label = 'Copied to clipboard!') {
  navigator.clipboard.writeText(text).then(() => {
    showToast(label);
  }).catch(err => {
    console.error('Clipboard copy failed', err);
  });
}

// Initialize Popup
document.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  setupFormatChips();
  setupInspectButton();
  setupEyedropper();
  setupSavePalette();
  setupLiveColorReplacer();
  setupDarkModeSimulator();
  setupCardGenerator();
  setupExport();
  scanActiveTab();

  refreshBtn.addEventListener('click', () => {
    scanActiveTab();
  });

  fontPreviewInput.addEventListener('input', () => {
    renderFonts();
  });
});

// Setup Navigation Tabs
function setupTabs() {
  const tabs = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-panel');

  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const targetId = `${btn.dataset.tab}Tab`;
      const panel = document.getElementById(targetId);
      if (panel) panel.classList.add('active');

      if (btn.dataset.tab === 'export') {
        updateExportCode();
      } else if (btn.dataset.tab === 'saved') {
        loadSavedPalettes();
      } else if (btn.dataset.tab === 'contrast') {
        renderContrast();
      } else if (btn.dataset.tab === 'gradients') {
        renderGradientsAndShadows();
      } else if (btn.dataset.tab === 'typescale') {
        renderTypeScale();
      }
    });
  });
}

// Format Selector
function setupFormatChips() {
  const chips = document.querySelectorAll('.chip');
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      chips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      currentFormat = chip.dataset.format;
      renderColors();
    });
  });
}

// Tab Messaging Helper
async function sendMessageToTab(message) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return null;

  try {
    return await chrome.tabs.sendMessage(tab.id, message);
  } catch (err) {
    await chrome.scripting.insertCSS({
      target: { tabId: tab.id },
      files: ['content_scripts/inspector.css']
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content_scripts/analyzer.js', 'content_scripts/inspector.js']
    });
    return await chrome.tabs.sendMessage(tab.id, message);
  }
}

// Scan Active Tab
async function scanActiveTab() {
  loadingView.style.display = 'flex';
  document.getElementById('colorsTab').classList.remove('active');

  try {
    const response = await sendMessageToTab({ action: 'SCAN_PAGE' });
    if (response && response.success) {
      pageData = response.data;
      updateHeader();
      renderColors();
      renderFonts();
      renderGradientsAndShadows();
      renderTypeScale();
      renderContrast();
      updateExportCode();
    } else {
      pageTitleEl.textContent = 'Unable to scan page (Protected URL)';
    }
  } catch (err) {
    console.error('Scan error:', err);
    pageTitleEl.textContent = 'Cannot inspect internal Chrome pages';
  } finally {
    loadingView.style.display = 'none';
    const activeTabBtn = document.querySelector('.tab-btn.active');
    const targetPanel = document.getElementById(`${activeTabBtn.dataset.tab}Tab`);
    if (targetPanel) targetPanel.classList.add('active');
  }
}

function updateHeader() {
  pageTitleEl.textContent = pageData.title || pageData.url || 'Unknown Webpage';
  colorsCountEl.textContent = pageData.colors.length;
  fontsCountEl.textContent = pageData.fonts.length;
}

// Render Colors Grid
function renderColors() {
  colorsGrid.innerHTML = '';

  if (pageData.colors.length === 0) {
    colorsGrid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: #94a3b8; padding: 20px;">No colors detected.</div>';
  } else {
    pageData.colors.forEach(color => {
      colorsGrid.appendChild(createColorCard(color));
    });
  }

  if (pageData.imageColors && pageData.imageColors.length > 0) {
    imageColorsSection.style.display = 'block';
    imageColorsGrid.innerHTML = '';
    pageData.imageColors.forEach(color => {
      imageColorsGrid.appendChild(createColorCard(color));
    });
  } else {
    imageColorsSection.style.display = 'none';
  }
}

function createColorCard(color) {
  let displayVal = color.hex;
  if (currentFormat === 'RGB' && color.rgb) displayVal = color.rgb;
  else if (currentFormat === 'HSL' && color.hsl) displayVal = color.hsl;

  const card = document.createElement('div');
  card.className = 'color-card';
  card.title = `${displayVal} (Click: Copy, Edit icon: Live Replace on Page)`;

  card.innerHTML = `
    <div class="color-swatch" style="background-color: ${color.hex};">
      <button class="btn-edit-color" title="Live Replace Color">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 20h9"></path>
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
        </svg>
      </button>
    </div>
    <span class="color-value">${displayVal}</span>
    <span class="color-count">${color.count}x</span>
  `;

  card.addEventListener('click', (e) => {
    if (e.target.closest('.btn-edit-color')) return;
    copyText(displayVal, `${displayVal} copied!`);
  });

  const editBtn = card.querySelector('.btn-edit-color');
  editBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    editingOriginalHex = color.hex;
    liveColorPicker.value = color.hex;
    liveColorPicker.click();
  });

  return card;
}

// Live Color Replacer Handlers
function setupLiveColorReplacer() {
  liveColorPicker.addEventListener('input', async (e) => {
    const newHex = e.target.value;
    if (editingOriginalHex) {
      await sendMessageToTab({
        action: 'REPLACE_COLOR',
        originalHex: editingOriginalHex,
        newHex: newHex
      });
      replacerNotice.style.display = 'flex';
      showToast(`Live Updated: ${editingOriginalHex} ➔ ${newHex}`);
    }
  });

  resetColorsBtn.addEventListener('click', async () => {
    await sendMessageToTab({ action: 'RESET_COLORS' });
    replacerNotice.style.display = 'none';
    showToast('Original page colors restored');
  });
}

// Dark Mode Simulator Toggle
function setupDarkModeSimulator() {
  darkModeSimBtn.addEventListener('click', async () => {
    const response = await sendMessageToTab({ action: 'TOGGLE_DARK_MODE' });
    if (response && response.success) {
      isDarkModeActive = response.isDark;
      if (isDarkModeActive) {
        darkModeSimBtn.classList.add('active-mode');
        showToast('Dark Mode Simulation Enabled');
      } else {
        darkModeSimBtn.classList.remove('active-mode');
        showToast('Dark Mode Simulation Disabled');
      }
    }
  });
}

// Shareable PNG Design Card Generator
function setupCardGenerator() {
  generateCardBtn.addEventListener('click', () => {
    if (!pageData.colors || pageData.colors.length === 0) {
      showToast('No colors available to generate card!');
      return;
    }

    const canvas = cardCanvas;
    const ctx = canvas.getContext('2d');
    const width = 800;
    const height = 480;
    canvas.width = width;
    canvas.height = height;

    // Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Decorative Glow Orbs
    const orbGrad = ctx.createRadialGradient(100, 100, 10, 100, 100, 250);
    orbGrad.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
    orbGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = orbGrad;
    ctx.fillRect(0, 0, width, height);

    // Title & Branding
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(pageData.title.substring(0, 36) || 'Website Palette', 40, 60);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(pageData.url.substring(0, 48) || '', 40, 88);

    // Color Swatches (Up to 6 main colors)
    const displayColors = pageData.colors.slice(0, 6);
    const swatchWidth = 105;
    const swatchHeight = 160;
    const startX = 40;
    const startY = 130;

    displayColors.forEach((col, idx) => {
      const x = startX + idx * (swatchWidth + 14);
      
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(x, startY, swatchWidth, swatchHeight, 12);
      ctx.fill();

      ctx.fillStyle = col.hex;
      ctx.beginPath();
      ctx.roundRect(x + 8, startY + 8, swatchWidth - 16, 95, 8);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(col.hex, x + swatchWidth / 2, startY + 128);

      ctx.fillStyle = '#64748b';
      ctx.font = '11px -apple-system, sans-serif';
      ctx.fillText(`${col.count}x used`, x + swatchWidth / 2, startY + 146);
      ctx.textAlign = 'left';
    });

    const primaryFont = pageData.fonts[0]?.family || 'System Sans-Serif';
    const secondaryFont = pageData.fonts[1]?.family || '';

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 15px -apple-system, sans-serif';
    ctx.fillText(`Typography: ${primaryFont}${secondaryFont ? ` & ${secondaryFont}` : ''}`, 40, 340);

    ctx.fillStyle = '#475569';
    ctx.font = '12px -apple-system, sans-serif';
    ctx.fillText('Generated by Site Palette & Font Inspector Ultra', 40, 440);

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `palette-card-${Date.now()}.png`;
    a.click();
    showToast('Palette Card Exported as PNG!');
  });
}

// Render Fonts List & Google Fonts Integration
function renderFonts() {
  fontsList.innerHTML = '';
  const previewText = fontPreviewInput.value || 'The quick brown fox jumps over the lazy dog.';

  if (pageData.fonts.length === 0) {
    fontsList.innerHTML = '<div style="text-align: center; color: #94a3b8; padding: 20px;">No fonts detected.</div>';
    return;
  }

  pageData.fonts.forEach(font => {
    const card = document.createElement('div');
    card.className = 'font-card';
    const weightsStr = font.weights.length ? font.weights.join(', ') : 'normal';

    card.innerHTML = `
      <div class="font-card-header">
        <span class="font-name">${font.family}</span>
        <div class="font-badges">
          <button class="btn-font-action btn-copy-gfont" title="Copy Google Fonts embed snippet">Embed Code</button>
          <span class="font-badge">${font.count}x</span>
          <span class="font-badge">${weightsStr}</span>
        </div>
      </div>
      <div class="font-preview" style="font-family: ${font.fullFamily};">
        ${previewText}
      </div>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.closest('.btn-copy-gfont')) return;
      copyText(font.family, `${font.family} copied!`);
    });

    const gfontBtn = card.querySelector('.btn-copy-gfont');
    gfontBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cleanName = font.family.replace(/\s+/g, '+');
      const embedCode = `<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=${cleanName}:wght@400;700&display=swap" rel="stylesheet">`;
      copyText(embedCode, `${font.family} Google Fonts link copied!`);
    });

    fontsList.appendChild(card);
  });
}

// Render Gradients & Box Shadows
function renderGradientsAndShadows() {
  gradientsList.innerHTML = '';
  shadowsList.innerHTML = '';

  const gradients = pageData.gradients || [];
  const shadows = pageData.shadows || [];

  if (gradients.length === 0) {
    gradientsList.innerHTML = '<div style="color: #94a3b8; font-size: 11px;">No CSS gradients detected.</div>';
  } else {
    gradients.forEach(grad => {
      const card = document.createElement('div');
      card.className = 'gradient-card';
      card.title = 'Click to copy CSS';
      card.innerHTML = `
        <div class="gradient-preview" style="background-image: ${grad};"></div>
        <span class="gradient-css">${grad}</span>
      `;
      card.addEventListener('click', () => {
        copyText(`background-image: ${grad};`, 'Gradient CSS copied!');
      });
      gradientsList.appendChild(card);
    });
  }

  if (shadows.length === 0) {
    shadowsList.innerHTML = '<div style="color: #94a3b8; font-size: 11px;">No box shadows detected.</div>';
  } else {
    shadows.forEach(sh => {
      const card = document.createElement('div');
      card.className = 'shadow-card';
      card.title = 'Click to copy CSS';
      card.innerHTML = `
        <div class="shadow-box-sample" style="box-shadow: ${sh};"></div>
        <span class="gradient-css" style="color: #f1f5f9;">${sh}</span>
      `;
      card.addEventListener('click', () => {
        copyText(`box-shadow: ${sh};`, 'Shadow CSS copied!');
      });
      shadowsList.appendChild(card);
    });
  }
}

// Render Type Scale Visualizer
function renderTypeScale() {
  typeScaleList.innerHTML = '';
  const scale = pageData.typeScale || [];

  if (scale.length === 0) {
    typeScaleList.innerHTML = '<div style="text-align: center; color: #94a3b8; padding: 20px;">No type scale data detected.</div>';
    return;
  }

  scale.forEach(item => {
    const row = document.createElement('div');
    row.className = 'typescale-row';
    const previewSize = Math.min(26, Math.max(11, item.size));

    row.innerHTML = `
      <div class="typescale-sample" style="font-size: ${previewSize}px;">
        ${item.size}px Typography Heading Sample
      </div>
      <div class="typescale-meta">
        <span class="typescale-size">${item.size}px</span>
        <span class="typescale-tag">(${item.tags})</span>
      </div>
    `;

    row.title = `Click to copy: font-size: ${item.size}px;`;
    row.addEventListener('click', () => {
      copyText(`font-size: ${item.size}px;`, `${item.size}px font size copied!`);
    });

    typeScaleList.appendChild(row);
  });
}

// Render WCAG Contrast Analysis
function renderContrast() {
  contrastList.innerHTML = '';
  const pairs = pageData.contrastPairs || [];

  if (pairs.length === 0) {
    contrastList.innerHTML = '<div style="text-align: center; color: #94a3b8; padding: 20px;">No contrast analysis found.</div>';
    return;
  }

  pairs.forEach(pair => {
    const card = document.createElement('div');
    card.className = 'contrast-card';

    let badgeClass = 'fail';
    let badgeText = 'FAIL';
    if (pair.passesAAA) {
      badgeClass = 'pass-aaa';
      badgeText = 'AAA (Optimal)';
    } else if (pair.passesAA) {
      badgeClass = 'pass-aa';
      badgeText = 'AA (Passed)';
    }

    card.innerHTML = `
      <div class="contrast-preview-chip" style="background-color: ${pair.bgColor}; color: ${pair.textColor};">
        ${pair.sampleText || 'Text Sample'}
      </div>
      <div class="contrast-ratio-box">
        <span class="contrast-ratio-num" style="color: ${pair.passesAA ? '#10b981' : '#ef4444'}">${pair.ratio}:1</span>
        <span class="badge-wcag ${badgeClass}">${badgeText}</span>
      </div>
    `;

    card.title = `Text: ${pair.textColor} / Background: ${pair.bgColor} (${pair.fontSize})`;
    card.addEventListener('click', () => {
      copyText(`${pair.textColor} on ${pair.bgColor} (Ratio: ${pair.ratio}:1)`, 'Contrast data copied!');
    });

    contrastList.appendChild(card);
  });
}

// Saved Palettes Storage Logic
function setupSavePalette() {
  savePaletteBtn.addEventListener('click', () => {
    if (!pageData.colors || pageData.colors.length === 0) {
      showToast('No colors to save!');
      return;
    }

    chrome.storage.local.get(['savedPalettes'], (result) => {
      const saved = result.savedPalettes || [];
      const newEntry = {
        id: Date.now(),
        title: pageData.title || 'Untitled Palette',
        url: pageData.url,
        date: new Date().toLocaleDateString('en-US'),
        colors: pageData.colors.slice(0, 10).map(c => c.hex),
        fonts: pageData.fonts.slice(0, 3).map(f => f.family)
      };

      saved.unshift(newEntry);
      chrome.storage.local.set({ savedPalettes: saved }, () => {
        showToast('Palette saved to favorites!');
      });
    });
  });

  clearSavedBtn.addEventListener('click', () => {
    chrome.storage.local.set({ savedPalettes: [] }, () => {
      loadSavedPalettes();
      showToast('Saved palettes cleared.');
    });
  });
}

function loadSavedPalettes() {
  chrome.storage.local.get(['savedPalettes'], (result) => {
    const saved = result.savedPalettes || [];
    savedPalettesList.innerHTML = '';

    if (saved.length === 0) {
      savedPalettesList.innerHTML = '<div style="text-align: center; color: #94a3b8; padding: 20px;">No saved palettes yet.</div>';
      return;
    }

    saved.forEach(item => {
      const card = document.createElement('div');
      card.className = 'saved-card';

      const swatchesHtml = item.colors.map(hex => `
        <div class="saved-mini-swatch" style="background-color: ${hex};" title="${hex}"></div>
      `).join('');

      card.innerHTML = `
        <div class="saved-card-header">
          <span class="saved-title">${item.title}</span>
          <span class="saved-date">${item.date}</span>
        </div>
        <div class="saved-swatches-strip">
          ${swatchesHtml}
        </div>
      `;

      card.addEventListener('click', () => {
        copyText(item.colors.join(', '), 'Palette colors copied!');
      });

      savedPalettesList.appendChild(card);
    });
  });
}

// Live Hover Inspector Setup
function setupInspectButton() {
  inspectBtn.addEventListener('click', async () => {
    try {
      const response = await sendMessageToTab({ action: 'TOGGLE_INSPECTOR' });
      if (response && response.success) {
        isInspectorActive = response.active;
        if (isInspectorActive) {
          inspectBtn.classList.add('inspecting');
          showToast('Inspector active. Hover over elements.');
          window.close();
        } else {
          inspectBtn.classList.remove('inspecting');
        }
      }
    } catch (err) {
      console.error('Inspector toggle failed:', err);
    }
  });
}

// Native Eyedropper API
function setupEyedropper() {
  if (!window.EyeDropper) {
    eyedropperBtn.style.display = 'none';
    return;
  }

  eyedropperBtn.addEventListener('click', async () => {
    try {
      const eyeDropper = new window.EyeDropper();
      const result = await eyeDropper.open();
      if (result && result.sRGBHex) {
        copyText(result.sRGBHex.toUpperCase(), `Eyedropper: ${result.sRGBHex.toUpperCase()}`);
      }
    } catch (err) {
      // Eyedropper cancelled
    }
  });
}

// Multi-Format Export Generator
function setupExport() {
  exportFormatSelect.addEventListener('change', updateExportCode);

  copyExportBtn.addEventListener('click', () => {
    copyText(exportCodeOutput.textContent, 'Export code copied!');
  });

  downloadExportBtn.addEventListener('click', () => {
    const format = exportFormatSelect.value;
    const content = exportCodeOutput.textContent;
    let filename = `site-palette.${format === 'css' ? 'css' : format === 'figma' || format === 'json' ? 'json' : format === 'scss' ? 'scss' : 'js'}`;
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File downloaded successfully!');
  });
}

function updateExportCode() {
  const format = exportFormatSelect.value;
  const colors = pageData.colors || [];
  const fonts = pageData.fonts || [];

  let code = '';

  if (format === 'css') {
    code = `/* Generated by Site Palette & Font Inspector Ultra */\n:root {\n`;
    colors.forEach((c, idx) => {
      code += `  --color-${idx + 1}: ${c.hex}; /* used ${c.count}x */\n`;
    });
    code += `\n  /* Typography */\n`;
    fonts.forEach((f, idx) => {
      code += `  --font-${idx + 1}: ${f.fullFamily};\n`;
    });
    code += `}`;
  } else if (format === 'figma') {
    const figmaTokens = {
      color: {},
      font: {}
    };
    colors.forEach((c, idx) => {
      figmaTokens.color[`color-${idx + 1}`] = {
        value: c.hex,
        type: 'color',
        description: `Extracted from ${pageData.title} (${c.count} uses)`
      };
    });
    fonts.forEach((f, idx) => {
      figmaTokens.font[`font-${idx + 1}`] = {
        value: f.family,
        type: 'fontFamilies'
      };
    });
    code = JSON.stringify(figmaTokens, null, 2);
  } else if (format === 'tailwind') {
    code = `// tailwind.config.js - Theme Extension\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n`;
    colors.slice(0, 16).forEach((c, idx) => {
      code += `        'brand-${idx + 1}': '${c.hex}',\n`;
    });
    code += `      },\n      fontFamily: {\n`;
    fonts.slice(0, 5).forEach((f, idx) => {
      code += `        'font-${idx + 1}': ['${f.family}'],\n`;
    });
    code += `      }\n    }\n  }\n};`;
  } else if (format === 'json') {
    const jsonOutput = {
      site: pageData.title,
      url: pageData.url,
      colors: colors.map(c => ({ hex: c.hex, rgb: c.rgb, hsl: c.hsl, count: c.count })),
      fonts: fonts.map(f => ({ family: f.family, weights: f.weights, count: f.count })),
      gradients: pageData.gradients,
      shadows: pageData.shadows
    };
    code = JSON.stringify(jsonOutput, null, 2);
  } else if (format === 'scss') {
    code = `// SCSS Variables\n`;
    colors.forEach((c, idx) => {
      code += `$color-${idx + 1}: ${c.hex};\n`;
    });
    fonts.forEach((f, idx) => {
      code += `$font-${idx + 1}: ${f.fullFamily};\n`;
    });
  }

  exportCodeOutput.textContent = code;
}
