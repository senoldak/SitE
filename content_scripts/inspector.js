/**
 * Site Palette & Font Inspector - Live Hover Inspector HUD
 * Real-time interactive inspection of DOM elements, typography, and colors.
 */

(function () {
  if (window.__SitePaletteInspectorLoaded) return;
  window.__SitePaletteInspectorLoaded = true;

  let isActive = false;
  let currentTarget = null;
  let overlayEl = null;
  let hudEl = null;
  let toastEl = null;

  function rgbToHex(rgbStr) {
    if (!rgbStr || rgbStr === 'transparent' || rgbStr === 'rgba(0, 0, 0, 0)') return 'none';
    const m = rgbStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (!m) return rgbStr;
    const r = parseInt(m[1], 10).toString(16).padStart(2, '0');
    const g = parseInt(m[2], 10).toString(16).padStart(2, '0');
    const b = parseInt(m[3], 10).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`.toUpperCase();
  }

  function createElements() {
    if (overlayEl) return;

    overlayEl = document.createElement('div');
    overlayEl.id = 'sp-inspector-overlay';
    overlayEl.style.display = 'none';

    hudEl = document.createElement('div');
    hudEl.id = 'sp-inspector-hud';

    toastEl = document.createElement('div');
    toastEl.className = 'sp-inspector-toast';
    toastEl.textContent = 'CSS Copied!';

    document.documentElement.appendChild(overlayEl);
    document.documentElement.appendChild(hudEl);
    document.documentElement.appendChild(toastEl);
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg || 'Copied to Clipboard!';
    toastEl.classList.add('sp-show');
    setTimeout(() => {
      toastEl.classList.remove('sp-show');
    }, 1800);
  }

  function onMouseMove(e) {
    if (!isActive) return;

    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || el === overlayEl || el === hudEl || el.closest('#sp-inspector-hud')) return;

    currentTarget = el;
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);

    overlayEl.style.display = 'block';
    overlayEl.style.top = `${rect.top}px`;
    overlayEl.style.left = `${rect.left}px`;
    overlayEl.style.width = `${rect.width}px`;
    overlayEl.style.height = `${rect.height}px`;

    const fontFam = style.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
    const fontSize = style.fontSize;
    const fontWeight = style.fontWeight;
    const lineHeight = style.lineHeight;
    const textColor = style.color;
    const textHex = rgbToHex(textColor);
    const bgColor = style.backgroundColor;
    const bgHex = rgbToHex(bgColor);

    const tagName = el.tagName.toLowerCase();
    const className = el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    const idName = el.id ? '#' + el.id : '';

    hudEl.innerHTML = `
      <div class="sp-hud-header">
        <span class="sp-hud-tag">&lt;${tagName}${idName}${className}&gt;</span>
        <span class="sp-hud-dim">${Math.round(rect.width)} × ${Math.round(rect.height)}px</span>
      </div>
      <div class="sp-hud-row">
        <span class="sp-hud-label">Font:</span>
        <span class="sp-hud-val">${fontFam} (${fontWeight})</span>
      </div>
      <div class="sp-hud-row">
        <span class="sp-hud-label">Size:</span>
        <span class="sp-hud-val">${fontSize} / ${lineHeight}</span>
      </div>
      <div class="sp-hud-row">
        <span class="sp-hud-label">Color:</span>
        <span class="sp-hud-val">
          <span class="sp-color-chip" style="background-color: ${textColor}"></span>
          ${textHex}
        </span>
      </div>
      ${bgHex !== 'none' ? `
      <div class="sp-hud-row">
        <span class="sp-hud-label">Bg:</span>
        <span class="sp-hud-val">
          <span class="sp-color-chip" style="background-color: ${bgColor}"></span>
          ${bgHex}
        </span>
      </div>` : ''}
      <div class="sp-hud-footer">Click: Copy CSS | Esc: Exit</div>
    `;

    hudEl.classList.add('sp-active');
    const hudW = 280;
    const hudH = 160;
    let posX = e.clientX + 16;
    let posY = e.clientY + 16;

    if (posX + hudW > window.innerWidth) {
      posX = e.clientX - hudW - 16;
    }
    if (posY + hudH > window.innerHeight) {
      posY = e.clientY - hudH - 16;
    }

    hudEl.style.left = `${Math.max(10, posX)}px`;
    hudEl.style.top = `${Math.max(10, posY)}px`;
  }

  function onClick(e) {
    if (!isActive || !currentTarget) return;
    e.preventDefault();
    e.stopPropagation();

    const style = window.getComputedStyle(currentTarget);
    const fontFam = style.fontFamily;
    const fontSize = style.fontSize;
    const fontWeight = style.fontWeight;
    const colorHex = rgbToHex(style.color);
    const bgHex = rgbToHex(style.backgroundColor);

    const snippet = `/* Extracted with Site Palette & Font Inspector */
font-family: ${fontFam};
font-size: ${fontSize};
font-weight: ${fontWeight};
color: ${colorHex};
${bgHex !== 'none' ? `background-color: ${bgHex};` : ''}`;

    navigator.clipboard.writeText(snippet).then(() => {
      showToast('CSS properties copied!');
    }).catch(() => {
      showToast('Color: ' + colorHex);
    });
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && isActive) {
      stopInspector();
    }
  }

  function startInspector() {
    createElements();
    isActive = true;
    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeyDown, true);
    document.body.style.cursor = 'crosshair';
  }

  function stopInspector() {
    isActive = false;
    if (overlayEl) overlayEl.style.display = 'none';
    if (hudEl) hudEl.classList.remove('sp-active');
    document.removeEventListener('mousemove', onMouseMove, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeyDown, true);
    document.body.style.cursor = '';
  }

  function toggleInspector() {
    if (isActive) {
      stopInspector();
      return false;
    } else {
      startInspector();
      return true;
    }
  }

  window.SitePaletteInspector = {
    start: startInspector,
    stop: stopInspector,
    toggle: toggleInspector,
    isActive: () => isActive
  };

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'START_INSPECTOR') {
      startInspector();
      sendResponse({ success: true, active: true });
    } else if (request.action === 'STOP_INSPECTOR') {
      stopInspector();
      sendResponse({ success: true, active: false });
    } else if (request.action === 'TOGGLE_INSPECTOR') {
      const state = toggleInspector();
      sendResponse({ success: true, active: state });
    }
    return true;
  });
})();
