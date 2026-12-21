let tops = [];
let bottoms = [];
let savedOutfits = [];
let topIndex = 0;
let bottomIndex = 0;

function parsePrice(str) {
  if (!str) return 0;
  const num = parseFloat(str.replace(/[^0-9.]/g, ''));
  return isNaN(num) ? 0 : num;
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function updateTotalPrice() {
  const topPrice = tops[topIndex] ? parsePrice(tops[topIndex].price) : 0;
  const bottomPrice = bottoms[bottomIndex] ? parsePrice(bottoms[bottomIndex].price) : 0;
  const total = topPrice + bottomPrice;
  document.getElementById('total-price').textContent = `Total: $${total.toFixed(2)}`;
}

// Runs inside a ThredUp product page to click the Favorite/Heart button
function clickThredUpFavoriteButton() {
  const findFavButton = () => {
    const buttons = Array.from(document.querySelectorAll('button, [role="button"]'));
    return buttons.find((btn) => {
      const label = (btn.getAttribute('aria-label') || '').toLowerCase();
      const testId = (btn.getAttribute('data-testid') || '').toLowerCase();
      const text = (btn.innerText || '').toLowerCase();
      return (
        label.includes('favorite') ||
        label.includes('wishlist') ||
        label.includes('heart') ||
        testId.includes('favorite') ||
        testId.includes('wishlist') ||
        text === 'favorite' ||
        text === 'save'
      );
    });
  };

  return new Promise((resolve) => {
    let attempts = 0;
    const maxAttempts = 12;

    const timer = setInterval(() => {
      attempts++;
      const btn = findFavButton();
      if (btn) {
        clearInterval(timer);
        const label = (btn.getAttribute('aria-label') || '').toLowerCase();
        const isPressed = btn.getAttribute('aria-pressed') === 'true';
        const alreadySaved =
          isPressed ||
          label.includes('remove') ||
          label.includes('unfavorite') ||
          label.includes('saved');

        if (!alreadySaved) {
          btn.click();
          resolve('favorited');
        } else {
          resolve('already_favorited');
        }
      } else if (attempts >= maxAttempts) {
        clearInterval(timer);
        resolve('not_found');
      }
    }, 500);
  });
}

async function favoriteOnThredUp(url) {
  let tabId = null;
  try {
    const tab = await chrome.tabs.create({ url, active: false });
    tabId = tab.id;

    await new Promise((resolve) => {
      const listener = (updatedTabId, info) => {
        if (updatedTabId === tabId && info.status === 'complete') {
          chrome.tabs.onUpdated.removeListener(listener);
          resolve();
        }
      };
      chrome.tabs.onUpdated.addListener(listener);
      setTimeout(() => {
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }, 10000);
    });

    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: clickThredUpFavoriteButton
    });

    const status = results?.[0]?.result || 'error';

    await new Promise((r) => setTimeout(r, 800));
    await chrome.tabs.remove(tabId);
    return status;
  } catch (err) {
    console.error('Failed to favorite:', url, err);
    if (tabId) {
      try { await chrome.tabs.remove(tabId); } catch (_) {}
    }
    return 'error';
  }
}

function renderCard(containerId, items, index, label, rowKey) {
  const el = document.getElementById(containerId);
  if (!items || items.length === 0) {
    el.innerHTML = `<div class="empty-state">No ${label.toLowerCase()} saved yet.<br>Open a filtered ThredUp page, click the extension icon, and save it here.</div>`;
    return;
  }

  const item = items[index];
  el.innerHTML = `
    <div class="card-top-bar">
      <span>${label}</span>
      <div>
        <span class="counter">${index + 1} / ${items.length}</span>
        <button class="remove-btn" data-remove="${rowKey}" title="Remove this item from list">✕ Remove</button>
      </div>
    </div>
    <div class="img-wrap">
      <img src="${item.img}" alt="${item.title}">
    </div>
    <div class="card-meta">
      <span class="card-price">${item.price || '—'}</span>
      <a class="card-link" href="${item.url}" target="_blank" rel="noopener">View on ThredUp ↗</a>
    </div>
  `;

  el.querySelector('[data-remove]').addEventListener('click', () => removeCurrentItem(rowKey));
}

function renderAll() {
  renderCard('top-card', tops, topIndex, 'Top', 'tops');
  renderCard('bottom-card', bottoms, bottomIndex, 'Bottom', 'bottoms');
  updateTotalPrice();
}

function renderSavedOutfits() {
  const listEl = document.getElementById('saved-list');
  document.getElementById('saved-count').textContent = savedOutfits.length;

  if (savedOutfits.length === 0) {
    listEl.innerHTML = `<div class="empty-state" style="margin-top:24px;">Click <strong>♥ Save Outfit</strong> (or press <strong>S</strong>) to pin combos you love and favorite them on ThredUp.</div>`;
    return;
  }

  listEl.innerHTML = '';
  savedOutfits.forEach((combo, idx) => {
    const total = parsePrice(combo.top.price) + parsePrice(combo.bottom.price);
    const card = document.createElement('div');
    card.className = 'saved-item';
    card.innerHTML = `
      <div class="saved-thumbs">
        <img src="${combo.top.img}" alt="Saved top">
        <img src="${combo.bottom.img}" alt="Saved bottom">
      </div>
      <div class="saved-footer">
        <span class="saved-price">$${total.toFixed(2)}</span>
        <button class="delete-combo" data-idx="${idx}">Remove</button>
      </div>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.classList.contains('delete-combo')) return;
      const tIdx = tops.findIndex((i) => i.url === combo.top.url);
      const bIdx = bottoms.findIndex((i) => i.url === combo.bottom.url);
      if (tIdx !== -1) topIndex = tIdx;
      if (bIdx !== -1) bottomIndex = bIdx;
      renderAll();
      showToast('Loaded saved outfit');
    });

    card.querySelector('.delete-combo').addEventListener('click', async () => {
      savedOutfits.splice(idx, 1);
      await chrome.storage.local.set({ savedOutfits });
      renderSavedOutfits();
    });

    listEl.appendChild(card);
  });
}

function step(row, delta) {
  if (row === 'top' && tops.length > 0) {
    topIndex = (topIndex + delta + tops.length) % tops.length;
    renderAll();
  } else if (row === 'bottom' && bottoms.length > 0) {
    bottomIndex = (bottomIndex + delta + bottoms.length) % bottoms.length;
    renderAll();
  }
}

function shuffle() {
  if (tops.length > 1) topIndex = Math.floor(Math.random() * tops.length);
  if (bottoms.length > 1) bottomIndex = Math.floor(Math.random() * bottoms.length);
  renderAll();
  showToast('Shuffled!');
}

async function saveCurrentOutfit() {
  const top = tops[topIndex];
  const bottom = bottoms[bottomIndex];
  if (!top || !bottom) {
    showToast('Save both a top and a bottom first');
    return;
  }

  const exists = savedOutfits.some(
    (c) => c.top.url === top.url && c.bottom.url === bottom.url
  );
  if (!exists) {
    savedOutfits.unshift({ top, bottom });
    await chrome.storage.local.set({ savedOutfits });
    renderSavedOutfits();
  }

  showToast('Favoriting on ThredUp...');
  const [topRes, bottomRes] = await Promise.all([
    favoriteOnThredUp(top.url),
    favoriteOnThredUp(bottom.url)
  ]);

  if (topRes === 'not_found' || bottomRes === 'not_found') {
    showToast('Saved locally (could not locate heart button)');
  } else if (topRes === 'error' || bottomRes === 'error') {
    showToast('Saved locally (error reaching ThredUp)');
  } else {
    showToast('Added to ThredUp Favorites! ♥');
  }
}

async function removeCurrentItem(rowKey) {
  if (rowKey === 'tops' && tops.length > 0) {
    tops.splice(topIndex, 1);
    if (topIndex >= tops.length) topIndex = Math.max(0, tops.length - 1);
    await chrome.storage.local.set({ tops });
  } else if (rowKey === 'bottoms' && bottoms.length > 0) {
    bottoms.splice(bottomIndex, 1);
    if (bottomIndex >= bottoms.length) bottomIndex = Math.max(0, bottoms.length - 1);
    await chrome.storage.local.set({ bottoms });
  }
  renderAll();
  showToast('Item removed');
}

// Mouse Wheel Scrolling over Tops or Bottoms cards
function attachWheelScroll(elementId, row) {
  const el = document.getElementById(elementId);
  let lastScrollTime = 0;

  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const now = Date.now();
      if (now - lastScrollTime < 60) return; // Prevents flying past items on smooth/fast wheels
      lastScrollTime = now;

      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (delta > 0) step(row, 1);
      else if (delta < 0) step(row, -1);
    },
    { passive: false }
  );
}

attachWheelScroll('top-card', 'top');
attachWheelScroll('bottom-card', 'bottom');

// Button Listeners
document.getElementById('top-prev').addEventListener('click', () => step('top', -1));
document.getElementById('top-next').addEventListener('click', () => step('top', 1));
document.getElementById('bottom-prev').addEventListener('click', () => step('bottom', -1));
document.getElementById('bottom-next').addEventListener('click', () => step('bottom', 1));
document.getElementById('shuffle-btn').addEventListener('click', shuffle);
document.getElementById('save-combo-btn').addEventListener('click', saveCurrentOutfit);

// Keyboard Shortcuts
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') step('top', -1);
  if (e.key === 'ArrowRight') step('top', 1);
  if (e.key.toLowerCase() === 'a') step('bottom', -1);
  if (e.key.toLowerCase() === 'd') step('bottom', 1);
  if (e.key.toLowerCase() === 'r') shuffle();
  if (e.key.toLowerCase() === 's') saveCurrentOutfit();
});

// Load Data
chrome.storage.local.get(['tops', 'bottoms', 'savedOutfits'], (data) => {
  tops = data.tops || [];
  bottoms = data.bottoms || [];
  savedOutfits = data.savedOutfits || [];
  renderAll();
  renderSavedOutfits();
});

// Directly polls your open ThredUp tab every 1.5s and appends new items as you scroll or change pages
function scrapeFromTab() {
  const url = decodeURIComponent(window.location.href).toLowerCase();
  const h1 = (document.querySelector('h1')?.innerText || '').toLowerCase();
  const combined = `${url} ${h1}`;

  let category = null;
  if (/(skirt|pant|jean|short|trouser|legging|bottom|culotte|jogger)/.test(combined)) {
    category = 'bottoms';
  } else if (/(top|shirt|blouse|sweater|tee|camisole|cardigan|hoodie|pullover|tunic|tank)/.test(combined)) {
    category = 'tops';
  }
  if (!category) return null;

  const items = [];
  const seen = new Set();

  document.querySelectorAll('a[href]').forEach((link) => {
    const href = link.href.split('?')[0];
    const looksLikeProduct = href.includes('/product/') || /\/\d{6,}/.test(href);
    if (!looksLikeProduct || seen.has(href)) return;

    const card =
      link.closest('article, li, [data-testid*="grid"], [data-testid*="product"]') ||
      link.parentElement;

    const imgCandidates = Array.from(
      card ? card.querySelectorAll('img') : link.querySelectorAll('img')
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

    let chosenImg =
      imgCandidates.find((img) => /front/i.test(img.alt || '') || /front/i.test(getUrl(img))) ||
      imgCandidates.find((img) => !/back/i.test(img.alt || '') && !/back/i.test(getUrl(img)));

    if (!chosenImg) {
      chosenImg = imgCandidates[0];
    } else if (imgCandidates.length > 1 && chosenImg === imgCandidates[0]) {
      const firstUrl = getUrl(imgCandidates[0]);
      const secondUrl = getUrl(imgCandidates[1]);
      if (!/front/i.test(firstUrl) && !/back/i.test(secondUrl)) {
        chosenImg = imgCandidates[1];
      }
    }

    const rawText = (card ? card.innerText : '').replace(/\s+/g, ' ').trim();
    const priceMatch = rawText.match(/\$\d+(?:\.\d{2})?/);

    seen.add(href);
    items.push({
      url: href,
      img: getUrl(chosenImg),
      title: (chosenImg.alt || '').trim() || 'ThredUp Item',
      price: priceMatch ? priceMatch[0] : ''
    });
  });

  return { category, items };
}

let isPolling = false;
async function pollThredUpTabs() {
  if (isPolling) return;
  isPolling = true;

  try {
    const tabs = await chrome.tabs.query({ url: '*://*.thredup.com/*' });
    for (const tab of tabs) {
      if (!tab.id) continue;
      let results;
      try {
        results = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: scrapeFromTab
        });
      } catch (_) {
        continue;
      }

      const payload = results?.[0]?.result;
      if (!payload || !payload.category || payload.items.length === 0) continue;

      if (payload.category === 'tops') {
        const existingUrls = new Set(tops.map((i) => i.url));
        const newItems = payload.items.filter((i) => !existingUrls.has(i.url));
        if (newItems.length > 0) {
          tops = [...tops, ...newItems];
          await chrome.storage.local.set({ tops });
          renderAll();
        }
      } else if (payload.category === 'bottoms') {
        const existingUrls = new Set(bottoms.map((i) => i.url));
        const newItems = payload.items.filter((i) => !existingUrls.has(i.url));
        if (newItems.length > 0) {
          bottoms = [...bottoms, ...newItems];
          await chrome.storage.local.set({ bottoms });
          renderAll();
        }
      }
    }
  } finally {
    isPolling = false;
  }
}

setInterval(pollThredUpTabs, 1500);
pollThredUpTabs();