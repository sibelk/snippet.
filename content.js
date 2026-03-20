(() => {
  const HIGHLIGHT_CLASS = 'snippet-saver-highlight';
  const PULSE_CLASS = 'snippet-saver-pulse';
  const TOAST_ID = 'snippet-saver-toast';

  const style = document.createElement('style');
  style.textContent = `
    .${HIGHLIGHT_CLASS} {
      background: #ffe066 !important;
      color: #1a1a18 !important;
      border-radius: 2px;
      padding: 0 1px;
      cursor: pointer;
      transition: background 0.2s;
      box-shadow: 0 0 0 1.5px #f0c000;
    }
    .${HIGHLIGHT_CLASS}:hover { background: #ffc93c !important; }
    .${PULSE_CLASS} {
      animation: snippetPulse 1s ease-out 3;
    }
    @keyframes snippetPulse {
      0%   { background: #ff6b35 !important; box-shadow: 0 0 0 6px rgba(255,107,53,0.35); }
      100% { background: #ffe066 !important; box-shadow: 0 0 0 1.5px #f0c000; }
    }
    #${TOAST_ID} {
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: #1a1a18;
      color: #f5f2eb;
      font-family: 'DM Mono', 'Courier New', monospace;
      font-size: 12px;
      padding: 10px 16px;
      border-radius: 4px;
      z-index: 2147483647;
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 0.25s, transform 0.25s;
      pointer-events: none;
      max-width: 280px;
    }
    #${TOAST_ID}.show { opacity: 1; transform: translateY(0); }
  `;
  document.head.appendChild(style);

  function showToast(msg) {
    let toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2800);
  }

  function highlightText(searchText) {
    const normalized = searchText.trim();
    if (!normalized || normalized.length < 3) return null;

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const tag = node.parentElement?.tagName?.toUpperCase();
          if (['SCRIPT','STYLE','NOSCRIPT','TEXTAREA','INPUT'].includes(tag)) return NodeFilter.FILTER_REJECT;
          if (node.parentElement?.classList?.contains(HIGHLIGHT_CLASS)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    const lowerSearch = normalized.toLowerCase();
    let firstMark = null;

    nodes.forEach(node => {
      const text = node.textContent;
      const lowerText = text.toLowerCase();
      let idx = lowerText.indexOf(lowerSearch);
      if (idx === -1) return;

      const frag = document.createDocumentFragment();
      let last = 0;
      while (idx !== -1) {
        if (idx > last) frag.appendChild(document.createTextNode(text.slice(last, idx)));
        const mark = document.createElement('mark');
        mark.className = HIGHLIGHT_CLASS;
        mark.textContent = text.slice(idx, idx + normalized.length);
        mark.title = 'Saved snippet — click to copy';
        mark.addEventListener('click', () => navigator.clipboard.writeText(mark.textContent).catch(() => {}));
        frag.appendChild(mark);
        if (!firstMark) firstMark = mark;
        last = idx + normalized.length;
        idx = lowerText.indexOf(lowerSearch, last);
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });

    return firstMark;
  }

  function scrollAndPulse(mark) {
    if (!mark) return;
    mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
    mark.classList.remove(PULSE_CLASS);
    void mark.offsetWidth;
    mark.classList.add(PULSE_CLASS);
    mark.addEventListener('animationend', () => mark.classList.remove(PULSE_CLASS), { once: true });
  }

  function clearHighlights() {
    document.querySelectorAll(`.${HIGHLIGHT_CLASS}`).forEach(el => {
      el.replaceWith(document.createTextNode(el.textContent));
    });
  }

  function highlightAllForPage(callback) {
    const pageBase = location.href.split('#')[0];
    chrome.storage.local.get({ snippets: [] }, ({ snippets }) => {
      const matches = snippets.filter(s => {
        try { return s.url.split('#')[0] === pageBase; } catch { return false; }
      });
      let total = 0;
      matches.forEach(s => { if (highlightText(s.text)) total++; });
      if (total > 0) showToast(`✂ ${total} saved snippet${total > 1 ? 's' : ''} highlighted`);
      if (callback) callback();
    });
  }

  // Listen for scroll-to command from background
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type !== 'SNIPPET_SCROLL') return;
    clearHighlights();

    const pageBase = location.href.split('#')[0];
    chrome.storage.local.get({ snippets: [] }, ({ snippets }) => {
      const matches = snippets.filter(s => {
        try { return s.url.split('#')[0] === pageBase; } catch { return false; }
      });

      let targetMark = null;
      matches.forEach(s => {
        const first = highlightText(s.text);
        if (!targetMark && s.text.trim() === msg.text.trim()) targetMark = first;
      });

      if (targetMark) {
        scrollAndPulse(targetMark);
      } else {
        showToast('⚠ Could not find snippet text on this page');
      }
    });
  });

  // On page load: highlight all snippets, then signal background we're ready
  function init() {
    highlightAllForPage(() => {
      chrome.runtime.sendMessage({ type: 'CONTENT_READY' }).catch(() => {});
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Re-highlight if storage changes
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.snippets) { clearHighlights(); highlightAllForPage(); }
  });
})();
