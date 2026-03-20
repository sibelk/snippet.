chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "saveSnippet",
    title: "Save Snippet",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "saveSnippet" && info.selectionText) {
    const snippet = {
      id: Date.now(),
      text: info.selectionText.trim(),
      url: tab.url,
      title: tab.title,
      savedAt: new Date().toISOString()
    };

    chrome.storage.local.get({ snippets: [] }, (data) => {
      const snippets = [snippet, ...data.snippets];
      chrome.storage.local.set({ snippets }, () => {
        chrome.action.setBadgeText({ text: "✓", tabId: tab.id });
        chrome.action.setBadgeBackgroundColor({ color: "#4ade80", tabId: tab.id });
        setTimeout(() => {
          chrome.action.setBadgeText({ text: "", tabId: tab.id });
        }, 1500);
      });
    });
  }
});

// Store a pending scroll request keyed by tabId
const pendingScrolls = {};

// Called from popup.js via message
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'OPEN_AND_SCROLL') {
    const { url, text } = msg;
    const pageBase = url.split('#')[0];

    chrome.tabs.query({}, (tabs) => {
      const existing = tabs.find(t => t.url && t.url.split('#')[0] === pageBase);

      if (existing) {
        // Tab open — store pending scroll and focus tab
        pendingScrolls[existing.id] = text;
        chrome.tabs.update(existing.id, { active: true });
        chrome.windows.update(existing.windowId, { focused: true });
        // Try sending immediately (content script already loaded)
        chrome.tabs.sendMessage(existing.id, { type: 'SNIPPET_SCROLL', text })
          .then(() => { delete pendingScrolls[existing.id]; })
          .catch(() => {
            // Content script not ready yet — pending will handle it
          });
      } else {
        // Open new tab
        chrome.tabs.create({ url }, (tab) => {
          pendingScrolls[tab.id] = text;
        });
      }
    });

    sendResponse({ ok: true });
    return true;
  }

  // Content script signals it's ready — send pending scroll if any
  if (msg.type === 'CONTENT_READY') {
    const tabId = sender.tab?.id;
    if (tabId && pendingScrolls[tabId]) {
      const text = pendingScrolls[tabId];
      delete pendingScrolls[tabId];
      chrome.tabs.sendMessage(tabId, { type: 'SNIPPET_SCROLL', text }).catch(() => {});
    }
  }
});
