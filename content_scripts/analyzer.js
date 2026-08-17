/**
 * Site Palette & Font Inspector v3.0 Ultra - Content Script Analyzer
 * Scans page DOM, computed styles, pseudo-elements, stylesheets, images,
 * gradients, box-shadows, calculates WCAG contrast ratios, and supports live on-page color replacement & dark mode simulator.
 */

(function () {
  if (window.__SitePaletteAnalyzerLoaded) return;
  window.__SitePaletteAnalyzerLoaded = true;

  let dynamicStyleElement = null;
  let darkModeStyleElement = null;
  let isDarkModeActive = false;
  const activeColorReplacements = new Map();

  function parseColor(str) {
    if (!str || str === 'transparent' || str === 'inherit' || str === 'initial' || str === 'currentColor') {
      return null;
    }

    const match = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
    if (match) {
      const r = parseInt(match[1], 10);
      const g = parseInt(match[2], 10);
      const b = parseInt(match[3], 10);
      const a = match[4] !== undefined ? parseFloat(match[4]) : 1;
      if (a === 0) return null;
      return colorDetails(r, g, b, a);
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#000000';
    ctx.fillStyle = str;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    return colorDetails(data[0], data[1], data[2], data[3] / 255);
  }

  function getLuminance(r, g, b) {
    const a = [r, g, b].map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
  }

  function getContrastRatio(lum1, lum2) {
    const lighter = Math.max(lum1, lum2);
    const darker = Math.min(lum1, lum2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function colorDetails(r, g, b, a = 1) {
    const hex = rgbToHex(r, g, b);
    const rgbStr = a < 1 ? `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})` : `rgb(${r}, ${g}, ${b})`;
    const hsl = rgbToHsl(r, g, b);
    const hslStr = a < 1 ? `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${a.toFixed(2)})` : `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
    const lum = getLuminance(r, g, b);
    const isDark = lum < 0.5;

    return {
      hex: hex.toUpperCase(),
      rgb: rgbStr,
      hsl: hslStr,
      raw: { r, g, b, a },
      luminance: lum,
      isDark
    };
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => {
      const hex = Math.round(x).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max === min) {
      h = s = 0;
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h = Math.round(h * 60);
    }
    return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function cleanFontFamily(str) {
    if (!str) return 'sans-serif';
    const first = str.split(',')[0].trim().replace(/['"]/g, '');
    return first || 'sans-serif';
  }

  // Extract Dominant Colors from Images
  function extractImageColors() {
    const images = Array.from(document.querySelectorAll('img')).slice(0, 10);
    const imgColors = new Map();

    images.forEach(img => {
      if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return;
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const w = Math.min(40, img.naturalWidth);
        const h = Math.min(40, img.naturalHeight);
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h).data;
        
        for (let i = 0; i < imgData.length; i += 16) {
          const r = imgData[i];
          const g = imgData[i + 1];
          const b = imgData[i + 2];
          const a = imgData[i + 3];
          if (a > 128) {
            const hex = rgbToHex(r, g, b).toUpperCase();
            imgColors.set(hex, (imgColors.get(hex) || 0) + 1);
          }
        }
      } catch (e) {
        // Cross-origin image canvas security restriction
      }
    });

    return Array.from(imgColors.entries())
      .map(([hex, count]) => ({ hex, count, isImageColor: true }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }

  // Scan full DOM for colors, fonts, gradients, shadows, and type scales
  function scanPage() {
    const colorMap = new Map();
    const fontMap = new Map();
    const gradients = new Set();
    const shadows = new Set();
    const contrastPairs = [];
    const typeScaleMap = new Map(); // sizePx -> { tags: Set, count }
    const elements = document.querySelectorAll('*');
    const totalElements = elements.length;

    function addColor(rawColor, source) {
      const parsed = parseColor(rawColor);
      if (!parsed) return;
      const key = parsed.hex;
      if (!colorMap.has(key)) {
        colorMap.set(key, {
          ...parsed,
          count: 0,
          sources: new Set()
        });
      }
      const entry = colorMap.get(key);
      entry.count++;
      entry.sources.add(source);
    }

    function addFont(fontFamily, weight, size) {
      const familyName = cleanFontFamily(fontFamily);
      if (!fontMap.has(familyName)) {
        fontMap.set(familyName, {
          family: familyName,
          fullFamily: fontFamily,
          weights: new Set(),
          sizes: new Set(),
          count: 0
        });
      }
      const entry = fontMap.get(familyName);
      entry.count++;
      if (weight) entry.weights.add(weight);
      if (size) entry.sizes.add(size);
    }

    // Traverse elements
    elements.forEach(el => {
      if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'LINK', 'META'].includes(el.tagName)) return;

      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return;

      // Extract colors
      addColor(style.backgroundColor, 'background');
      addColor(style.color, 'text');
      if (style.borderTopWidth !== '0px' && style.borderTopStyle !== 'none') {
        addColor(style.borderTopColor, 'border');
      }
      if (el.tagName.toLowerCase() === 'svg' || el.closest('svg')) {
        addColor(style.fill, 'svg-fill');
        addColor(style.stroke, 'svg-stroke');
      }

      // Check Gradients & Shadows
      if (style.backgroundImage && (style.backgroundImage.includes('gradient') || style.backgroundImage.includes('linear') || style.backgroundImage.includes('radial'))) {
        gradients.add(style.backgroundImage);
      }
      if (style.boxShadow && style.boxShadow !== 'none') {
        shadows.add(style.boxShadow);
      }

      // Check text-to-background contrast & Type scale
      const hasText = Array.from(el.childNodes).some(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0);
      if (hasText) {
        const textColor = parseColor(style.color);
        let bgStyle = style.backgroundColor;
        
        let parent = el.parentElement;
        while (parent && (!bgStyle || bgStyle === 'transparent' || bgStyle === 'rgba(0, 0, 0, 0)')) {
          bgStyle = window.getComputedStyle(parent).backgroundColor;
          parent = parent.parentElement;
        }
        const bgColor = parseColor(bgStyle) || { hex: '#FFFFFF', rgb: 'rgb(255, 255, 255)', luminance: 1.0 };

        const fontSizePx = Math.round(parseFloat(style.fontSize) || 16);
        const tag = el.tagName.toLowerCase();

        // Add to Type Scale
        if (!typeScaleMap.has(fontSizePx)) {
          typeScaleMap.set(fontSizePx, { size: fontSizePx, tags: new Set(), count: 0 });
        }
        const tsEntry = typeScaleMap.get(fontSizePx);
        tsEntry.tags.add(tag);
        tsEntry.count++;

        if (textColor && bgColor) {
          const ratio = getContrastRatio(textColor.luminance, bgColor.luminance);
          const isLargeText = fontSizePx >= 24 || (fontSizePx >= 18.66 && (style.fontWeight === 'bold' || parseInt(style.fontWeight) >= 700));
          
          const passesAA = isLargeText ? ratio >= 3.0 : ratio >= 4.5;
          const passesAAA = isLargeText ? ratio >= 4.5 : ratio >= 7.0;

          contrastPairs.push({
            sampleText: el.textContent.trim().substring(0, 24),
            tagName: tag,
            textColor: textColor.hex,
            bgColor: bgColor.hex,
            ratio: parseFloat(ratio.toFixed(2)),
            fontSize: `${fontSizePx}px`,
            passesAA,
            passesAAA
          });
        }

        addFont(style.fontFamily, style.fontWeight, style.fontSize);
      }
    });

    const externalFonts = [];
    const fontLinks = document.querySelectorAll('link[href*="fonts.googleapis.com"], link[href*="use.typekit.net"], link[href*="fonts.cdnfonts.com"]');
    fontLinks.forEach(link => {
      externalFonts.push(link.href);
    });

    const colors = Array.from(colorMap.values())
      .map(c => ({
        hex: c.hex,
        rgb: c.rgb,
        hsl: c.hsl,
        isDark: c.isDark,
        luminance: c.luminance,
        count: c.count,
        sources: Array.from(c.sources)
      }))
      .sort((a, b) => b.count - a.count);

    const imageColors = extractImageColors();

    const fonts = Array.from(fontMap.values())
      .map(f => ({
        family: f.family,
        fullFamily: f.fullFamily,
        weights: Array.from(f.weights).sort((a, b) => parseInt(a) - parseInt(b)),
        sizes: Array.from(f.sizes).slice(0, 5),
        count: f.count
      }))
      .sort((a, b) => b.count - a.count);

    const uniqueContrastPairs = [];
    const seenPairs = new Set();
    contrastPairs.forEach(p => {
      const key = `${p.textColor}-${p.bgColor}-${p.passesAA}`;
      if (!seenPairs.has(key)) {
        seenPairs.add(key);
        uniqueContrastPairs.push(p);
      }
    });

    const typeScale = Array.from(typeScaleMap.values())
      .map(ts => ({
        size: ts.size,
        tags: Array.from(ts.tags).slice(0, 3).join(', '),
        count: ts.count
      }))
      .sort((a, b) => b.size - a.size);

    return {
      title: document.title,
      url: window.location.href,
      totalElements,
      colors,
      imageColors,
      fonts,
      gradients: Array.from(gradients).slice(0, 6),
      shadows: Array.from(shadows).slice(0, 6),
      typeScale,
      contrastPairs: uniqueContrastPairs.slice(0, 20),
      externalFonts
    };
  }

  // Live Color Replacement Engine
  function applyColorReplacement(originalHex, newHex) {
    if (!dynamicStyleElement) {
      dynamicStyleElement = document.createElement('style');
      dynamicStyleElement.id = 'sp-color-replacer-style';
      document.head.appendChild(dynamicStyleElement);
    }

    activeColorReplacements.set(originalHex.toUpperCase(), newHex.toUpperCase());

    let cssRules = '/* Live Theme Color Replacer */\n';
    activeColorReplacements.forEach((replacement, orig) => {
      cssRules += `
        [style*="${orig}" i], [style*="${orig.toLowerCase()}"] {
          background-color: ${replacement} !important;
        }
      `;
    });

    const elements = document.querySelectorAll('*');
    elements.forEach(el => {
      const comp = window.getComputedStyle(el);
      const bgHex = rgbToHex(parseColor(comp.backgroundColor)?.raw?.r || 0, parseColor(comp.backgroundColor)?.raw?.g || 0, parseColor(comp.backgroundColor)?.raw?.b || 0);
      const txtHex = rgbToHex(parseColor(comp.color)?.raw?.r || 0, parseColor(comp.color)?.raw?.g || 0, parseColor(comp.color)?.raw?.b || 0);

      if (bgHex.toUpperCase() === originalHex.toUpperCase()) {
        el.dataset.spOriginalBg = el.style.backgroundColor || comp.backgroundColor;
        el.style.backgroundColor = newHex;
      }
      if (txtHex.toUpperCase() === originalHex.toUpperCase()) {
        el.dataset.spOriginalColor = el.style.color || comp.color;
        el.style.color = newHex;
      }
    });

    dynamicStyleElement.textContent = cssRules;
  }

  function resetColorReplacements() {
    if (dynamicStyleElement) {
      dynamicStyleElement.remove();
      dynamicStyleElement = null;
    }
    activeColorReplacements.clear();

    const elements = document.querySelectorAll('[data-sp-original-bg], [data-sp-original-color]');
    elements.forEach(el => {
      if (el.dataset.spOriginalBg !== undefined) {
        el.style.backgroundColor = el.dataset.spOriginalBg;
        delete el.dataset.spOriginalBg;
      }
      if (el.dataset.spOriginalColor !== undefined) {
        el.style.color = el.dataset.spOriginalColor;
        delete el.dataset.spOriginalColor;
      }
    });
  }

  // Dark Mode Simulator
  function toggleDarkMode() {
    isDarkModeActive = !isDarkModeActive;
    if (isDarkModeActive) {
      if (!darkModeStyleElement) {
        darkModeStyleElement = document.createElement('style');
        darkModeStyleElement.id = 'sp-dark-mode-simulator';
        darkModeStyleElement.textContent = `
          html {
            filter: invert(1) hue-rotate(180deg) !important;
          }
          img, video, iframe, canvas, svg, [style*="background-image"] {
            filter: invert(1) hue-rotate(180deg) !important;
          }
        `;
        document.head.appendChild(darkModeStyleElement);
      }
    } else {
      if (darkModeStyleElement) {
        darkModeStyleElement.remove();
        darkModeStyleElement = null;
      }
    }
    return isDarkModeActive;
  }

  window.SitePaletteAnalyzer = { scanPage, applyColorReplacement, resetColorReplacements, toggleDarkMode };

  // Listen for messages from popup or background
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'SCAN_PAGE') {
      try {
        const result = scanPage();
        sendResponse({ success: true, data: result });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
    } else if (request.action === 'REPLACE_COLOR') {
      applyColorReplacement(request.originalHex, request.newHex);
      sendResponse({ success: true });
    } else if (request.action === 'RESET_COLORS') {
      resetColorReplacements();
      sendResponse({ success: true });
    } else if (request.action === 'TOGGLE_DARK_MODE') {
      const state = toggleDarkMode();
      sendResponse({ success: true, isDark: state });
    }
    return true;
  });
})();
