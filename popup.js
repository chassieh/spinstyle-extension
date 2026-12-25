const statusEl = document.getElementById('status');
const topsCountEl = document.getElementById('tops-count');
const bottomsCountEl = document.getElementById('bottoms-count');

async function updateCounts() {
  const { tops = [], bottoms = [] } = await chrome.storage.local.get(['tops', 'bottoms']);
  topsCountEl.textContent = `${tops.length} saved`;
  bottomsCountEl.textContent = `${bottoms.length} saved`;
}

async function captureToRow(rowKey, label) {
  statusEl.textContent = 'Scanning page...';
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || !tab.url || !tab.url.includes('thredup.com')) {
    statusEl.textContent = 'Open a ThredUp page first.';
    return;
  }

  try {
    // Inject shared scraper.js first, then run extractThredUpItems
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

document.getElementById('save-tops').addEventListener('click', () => captureToRow('tops', 'Tops'));
document.getElementById('save-bottoms').addEventListener('click', () => captureToRow('bottoms', 'Bottoms'));

document.getElementById('open-matcher').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('matcher.html') });
});

document.getElementById('clear-data').addEventListener('click', async () => {
  await chrome.storage.local.remove(['tops', 'bottoms', 'dismissedUrls']);
  await updateCounts();
  statusEl.textContent = 'Cleared saved items.';
});

updateCounts();