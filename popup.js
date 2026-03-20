let allSnippets = [];

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day:'2-digit', month:'short' })
    + ' ' + d.toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' });
}

function shortUrl(url) {
  try {
    const u = new URL(url);
    return u.hostname.replace('www.', '') + (u.pathname !== '/' ? u.pathname : '');
  } catch { return url; }
}

function renderSnippets(snippets) {
  const list = document.getElementById('snippet-list');
  document.getElementById('count-badge').textContent = `${allSnippets.length} saved`;

  if (snippets.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <span class="big">✂</span>
        ${allSnippets.length === 0
          ? 'Select text on any page,<br>right-click → <strong>Save Snippet</strong>'
          : 'No snippets match your filter'}
      </div>`;
    return;
  }

  list.innerHTML = snippets.map(s => `
    <div class="snippet-item" data-id="${s.id}" title="Click to jump to this snippet on the page">
      <div class="snippet-text">${escapeHtml(s.text)}</div>
      <div class="snippet-meta">
        <span class="snippet-url" title="${escapeHtml(s.url)}">${escapeHtml(shortUrl(s.url))}</span>
        <span class="snippet-date">${formatDate(s.savedAt)}</span>
      </div>
      <button class="delete-btn" data-id="${s.id}" title="Delete">×</button>
    </div>
  `).join('');

  list.querySelectorAll('.snippet-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.classList.contains('delete-btn')) return;
      const id = Number(item.dataset.id);
      const snippet = allSnippets.find(s => s.id === id);
      if (snippet) {
        // Tell background to open tab and scroll — it handles the ready handshake
        chrome.runtime.sendMessage({
          type: 'OPEN_AND_SCROLL',
          url: snippet.url,
          text: snippet.text
        });
      }
    });
  });

  list.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = Number(btn.dataset.id);
      allSnippets = allSnippets.filter(s => s.id !== id);
      chrome.storage.local.set({ snippets: allSnippets }, applyFilter);
    });
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function applyFilter() {
  const q = document.getElementById('search').value.toLowerCase().trim();
  if (!q) { renderSnippets(allSnippets); return; }
  renderSnippets(allSnippets.filter(s =>
    s.text.toLowerCase().includes(q) ||
    s.url.toLowerCase().includes(q) ||
    (s.title || '').toLowerCase().includes(q)
  ));
}

chrome.storage.local.get({ snippets: [] }, (data) => {
  allSnippets = data.snippets;
  renderSnippets(allSnippets);
});

document.getElementById('search').addEventListener('input', applyFilter);

document.getElementById('clear-all').addEventListener('click', () => {
  if (allSnippets.length === 0) return;
  if (confirm(`Delete all ${allSnippets.length} snippets?`)) {
    allSnippets = [];
    chrome.storage.local.set({ snippets: [] }, applyFilter);
  }
});

document.getElementById('export-json').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(allSnippets, null, 2)], { type: 'application/json' });
  downloadBlob(blob, 'snippets.json');
});

document.getElementById('export-csv').addEventListener('click', () => {
  const header = ['id', 'text', 'url', 'title', 'savedAt'];
  const rows = allSnippets.map(s =>
    header.map(k => `"${String(s[k] || '').replace(/"/g, '""')}"`).join(',')
  );
  downloadBlob(new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv' }), 'snippets.csv');
});

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
