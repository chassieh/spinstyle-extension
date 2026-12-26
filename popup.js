const statusEl = document.getElementById('status');

const CATEGORY_META = [
  { key: 'tops', label: 'Tops', countId: 'tops-count', saveId: 'save-tops', clearId: 'clear-tops' },
  { key: 'bottoms', label: 'Bottoms', countId: 'bottoms-count', saveId: 'save-bottoms', clearId: 'clear-bottoms' },
  { key: 'dresses', label: 'Dresses', countId: 'dresses-count', saveId: 'save-dresses', clearId: 'clear-dresses' },
  { key: 'shoes', label: 'Shoes', countId: 'shoes-count', saveId: 'save-shoes', clearId: 'clear-shoes' },
  { key: 'accessories', label: 'Bags/Acc', countId: 'accessories-count', saveId: 'save-accessories', clearId: 'clear-accessories' }
];

async function updateCounts() {
  const keys = CATEGORY_META.map((c) => c.key);
  const data = await chrome.storage.local.get(keys);
  CATEGORY_META.forEach((c) => {
    const el = document.getElementById(c.countId);
    if (el) el.textContent = `${(data[c.key] || []).length} saved`;
  });
}

async function captureToRow(rowKey, label) {
  statusEl.textContent = 'Scanning page...';
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || !tab.url || !tab.url.includes('thredup.com')) {
    statusEl.textContent = 'Open a ThredUp page first.';
    return;
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['scraper.js']
    });

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => extractThredUpItems()
    });

    const items = results?.[0]?.result || [];
    if (items.length === 0) {
      statusEl.textContent = 'No items found. Try scrolling down first.';
      return;
    }

    await chrome.storage.local.set({ [rowKey]: items });
    await updateCounts();
    statusEl.textContent = `Saved ${items.length} items to ${label}!`;
  } catch (err) {
    statusEl.textContent = 'Error reading page.';
    console.error(err);
  }
}

async function clearCategory(rowKey, label) {
  await chrome.storage.local.set({ [rowKey]: [] });
  await updateCounts();
  statusEl.textContent = `Cleared ${label}.`;
}

CATEGORY_META.forEach((c) => {
  const saveBtn = document.getElementById(c.saveId);
  if (saveBtn) saveBtn.addEventListener('click', () => captureToRow(c.key, c.label));

  const clearBtn = document.getElementById(c.clearId);
  if (clearBtn) clearBtn.addEventListener('click', () => clearCategory(c.key, c.label));
});

document.getElementById('open-matcher').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('matcher.html') });
});

document.getElementById('clear-data').addEventListener('click', async () => {
  await chrome.storage.local.remove(['tops', 'bottoms', 'dresses', 'shoes', 'accessories', 'dismissedUrls']);
  await updateCounts();
  statusEl.textContent = 'Cleared all saved items.';
});

updateCounts();