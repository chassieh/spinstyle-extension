const statusEl = document.getElementById('status');
const topsCountEl = document.getElementById('tops-count');
const bottomsCountEl = document.getElementById('bottoms-count');

async function updateCounts() {
  const { tops = [], bottoms = [] } = await chrome.storage.local.get(['tops', 'bottoms']);
  topsCountEl.textContent = `${tops.length} saved`;
  bottomsCountEl.textContent = `${bottoms.length} saved`;
}

// This function runs directly inside the ThredUp webpage DOM
function scrapeThredUpPage() {
  const items = [];
  const seenUrls = new Set();

  const allLinks = document.querySelectorAll('a[href]');

  allLinks.forEach((link) => {
    const href = link.href.split('?')[0];
    const looksLikeProduct =
      href.includes('/product/') ||
      /\/\d{6,}/.test(href);

    if (!looksLikeProduct || seenUrls.has(href)) return;

    const card = link.closest('article, li, [data-testid*="grid"], [data-testid*="product"]') || link.parentElement;

    // Collect all candidate images inside the card/link
    const imgCandidates = Array.from(
      (card ? card.querySelectorAll('img') : link.querySelectorAll('img'))
    ).filter((img) => {
      const src =
        img.currentSrc ||
        img.src ||
        img.getAttribute('data-src') ||
        (img.srcset ? img.srcset.split(',')[0].trim().split(' ')[0] : '');
      return src && !src.startsWith('data:');
    });

    if (imgCandidates.length === 0) return;

    const getUrl = (img) =>
      img.currentSrc ||
      img.src ||
      img.getAttribute('data-src') ||
      (img.srcset ? img.srcset.split(',')[0].trim().split(' ')[0] : '');

    // Pick the best "front" photo:
    // 1. Prefer an image whose URL or alt text explicitly says "front"
    // 2. Otherwise pick one that does NOT say "back"
    // 3. If there are multiple images and neither mentions front/back, pick the second one (often the front layer if hover swaps them)
    let chosenImg =
      imgCandidates.find((img) => /front/i.test(img.alt || '') || /front/i.test(getUrl(img))) ||
      imgCandidates.find((img) => !/back/i.test(img.alt || '') && !/back/i.test(getUrl(img)));

    if (!chosenImg) {
      chosenImg = imgCandidates[0];
    } else if (imgCandidates.length > 1 && chosenImg === imgCandidates[0]) {
      // If both look identical by alt/url, the first in DOM is sometimes the hover/back image
      const firstUrl = getUrl(imgCandidates[0]);
      const secondUrl = getUrl(imgCandidates[1]);
      if (!/front/i.test(firstUrl) && !/back/i.test(secondUrl)) {
        chosenImg = imgCandidates[1];
      }
    }

    const imgUrl = getUrl(chosenImg);
    const rawText = (card ? card.innerText : '').replace(/\s+/g, ' ').trim();
    const priceMatch = rawText.match(/\$\d+(?:\.\d{2})?/);

    seenUrls.add(href);
    items.push({
      url: href,
      img: imgUrl,
      title: (chosenImg.alt || '').trim() || 'ThredUp Item',
      price: priceMatch ? priceMatch[0] : ''
    });
  });

  return items;
}

async function captureToRow(rowKey, label) {
  statusEl.textContent = 'Scanning page...';
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || !tab.url || !tab.url.includes('thredup.com')) {
    statusEl.textContent = 'Open a ThredUp page first.';
    return;
  }

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: scrapeThredUpPage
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
  await chrome.storage.local.remove(['tops', 'bottoms']);
  await updateCounts();
  statusEl.textContent = 'Cleared saved items.';
});

updateCounts();