/**
 * Site Palette & Font Inspector v3.0 - Background Service Worker
 * Handles global keyboard shortcuts and tab lifecycle.
 */

chrome.runtime.onInstalled.addListener(() => {
  console.log('Site Palette & Font Inspector Pro v3.0 installed successfully.');
});

// Handle Global Keyboard Commands (e.g. Alt+Shift+I)
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-inspector') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return;

    try {
      await chrome.tabs.sendMessage(tab.id, { action: 'TOGGLE_INSPECTOR' });
    } catch (err) {
      // Inject scripts if not present
      await chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ['content_scripts/inspector.css']
      });
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content_scripts/analyzer.js', 'content_scripts/inspector.js']
      });
      await chrome.tabs.sendMessage(tab.id, { action: 'TOGGLE_INSPECTOR' });
    }
  }
});
