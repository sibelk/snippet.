# Snippet. ✂

> Save selected text from any webpage, right from your right-click menu.

A minimal Chrome extension that captures highlighted text + page URL to your browser's local storage. No account, no server, no internet connection required.

---

## Features

| | Feature | Description |
|---|---|---|
| ✂ | **Right-click capture** | Select text → right-click → Save Snippet. A green ✓ badge confirms the save. |
| 🟡 | **Auto-highlight** | When you revisit a page you've saved from, your snippets are highlighted in yellow automatically. |
| 🎯 | **Scroll & pulse** | Click a snippet in the popup — the extension opens the page, scrolls to the text, and pulses it orange to signal its location. |
| 🔍 | **Filter** | Search snippets by content, URL, or page title. |
| ↓ | **Export** | Download all snippets as JSON or CSV with one click. |
| × | **Delete** | Remove individual snippets or wipe everything with Clear all. |

---

## File Structure

```
snippet-saver/
├── manifest.json     # Extension config, permissions, content script declaration
├── background.js     # Service worker — context menu, storage, tab/scroll orchestration
├── content.js        # Injected into every page — highlights snippets, handles scroll+pulse
├── popup.html        # Extension popup UI markup and styles
├── popup.js          # Popup logic — render, filter, export, delete, jump-to-snippet
└── icon.png          # Extension icon (16 / 48 / 128 px)
```

---

## Installation

### 1. Download & unzip
Download `snippet-saver.zip` and unzip it anywhere on your computer.

### 2. Load in Chrome
1. Open Chrome and navigate to `chrome://extensions`
2. Toggle **Developer mode** on (top-right corner)
3. Click **Load unpacked** and select the `snippet-saver` folder
4. The Snippet. icon appears in your toolbar — you're done

### Updating after changes
Go to `chrome://extensions` → find Snippet Saver → click the **↺ refresh** button. No need to reinstall from scratch.

---

## How to Use

### Saving a snippet
1. Select any text on any webpage
2. Right-click → **Save Snippet**
3. A green ✓ badge flashes on the extension icon to confirm

### Viewing your snippets
- Click the **Snippet.** icon in the toolbar
- All saved snippets appear, newest first
- Type in the search box to filter by text, URL, or page title

### Jumping to a snippet on its page
- Click any snippet row in the popup
- The extension opens or focuses the tab for that page
- It scrolls directly to the saved text and pulses it orange to signal its location

### Deleting snippets
- Hover a snippet and click **×** to delete it individually
- Click **Clear all** to wipe everything (a confirmation prompt appears)

### Exporting
- Click **↓ JSON** to download all snippets as a JSON file
- Click **↓ CSV** to download as a spreadsheet-compatible CSV

Exported fields: `id`, `text`, `url`, `title`, `savedAt`

---

## Permissions

| Permission | Reason |
|---|---|
| `contextMenus` | Adds the Save Snippet item to the right-click menu |
| `storage` | Stores and retrieves snippets in `chrome.storage.local` |
| `activeTab` | Reads the current tab's URL and title when saving |
| `tabs` | Queries open tabs to find and focus the right one when jumping to a snippet |

> No data is ever sent to any server. All storage is local to your browser.

---

## Notes & Limitations

- Highlight matching is case-insensitive and exact-text based
- Snippets are matched to pages by URL (ignoring `#` anchors)
- Dynamic pages (SPAs) may occasionally not highlight if content loads after the script runs
- `chrome.storage.local` has a 5 MB limit — more than enough for thousands of snippets
- Snippets are not synced across devices (by design — use Export for that)
