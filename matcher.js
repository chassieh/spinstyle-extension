let tops = [];
let bottoms = [];
let savedOutfits = [];
let dismissedUrls = [];
let boards = ['All Outfits', 'Favorites', 'Work', 'Weekend', 'Date Night'];
let activeBoard = 'All Outfits';

let topIndex = 0;
let bottomIndex = 0;
let topLocked = false;
let bottomLocked = false;
let topScale = 1;
let bottomScale = 1;

let filters = {
  color: 'all',
  maxTop: null,
  maxBottom: null,
  maxTotal: null
};

function parsePrice(str) {
  if (!str) return 0;
  const num = parseFloat(String(str).replace(/[^0-9.]/g, ''));
  return isNaN(num) ? 0 : num;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

function getFilteredTops() {
  return tops.filter((item) => {
    if (filters.color !== 'all' && (item.color || '').toLowerCase() !== filters.color) {
      return false;
    }
    if (filters.maxTop !== null && parsePrice(item.price) > filters.maxTop) {
      return false;
    }
    return true;
  });
}

function getFilteredBottoms() {
  return bottoms.filter((item) => {
    if (filters.color !== 'all' && (item.color || '').toLowerCase() !== filters.color) {
      return false;
    }
    if (filters.maxBottom !== null && parsePrice(item.price) > filters.maxBottom) {
      return false;
    }
    return true;
  });
}

function clampIndices(fTops, fBottoms) {
  if (fTops.length === 0) topIndex = 0;
  else if (topIndex >= fTops.length) topIndex = fTops.length - 1;
  else if (topIndex < 0) topIndex = 0;

  if (fBottoms.length === 0) bottomIndex = 0;
  else if (bottomIndex >= fBottoms.length) bottomIndex = fBottoms.length - 1;
  else if (bottomIndex < 0) bottomIndex = 0;
}

function updateTotalPrice(fTops, fBottoms) {
  const topPrice = fTops[topIndex] ? parsePrice(fTops[topIndex].price) : 0;
  const bottomPrice = fBottoms[bottomIndex] ? parsePrice(fBottoms[bottomIndex].price) : 0;
  const total = topPrice + bottomPrice;

  const badge = document.getElementById('total-price');
  if (badge) {
    if (filters.maxTotal !== null) {
      badge.textContent = `Total: $${total.toFixed(2)} / $${filters.maxTotal.toFixed(0)}`;
      badge.classList.toggle('over-budget', total > filters.maxTotal);
    } else {
      badge.textContent = `Total: $${total.toFixed(2)}`;
      badge.classList.remove('over-budget');
    }
  }

  const statusEl = document.getElementById('filter-status');
  if (statusEl) {
    statusEl.textContent =
      `Showing ${fTops.length}/${tops.length} tops · ${fBottoms.length}/${bottoms.length} bottoms`;
  }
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

// Runs inside a ThredUp product page to detect if sold out
function checkIfSoldOutOnPage() {
  const bodyText = (document.body.innerText || '').toLowerCase();
  const soldSignals = ['sold out', 'item has been sold', 'no longer available', 'this item sold'];
  return soldSignals.some((sig) => bodyText.includes(sig));
}

// Runs inside a ThredUp product page to click Add to Cart
function clickAddToCartButton() {
  const buttons = Array.from(document.querySelectorAll('button, [role="button"]'));
  const btn = buttons.find((b) => {
    const t = (b.innerText || '').toLowerCase();
    const l = (b.getAttribute('aria-label') || '').toLowerCase();
    return (
      t.includes('add to cart') ||
      t.includes('add to bag') ||
      l.includes('add to cart') ||
      l.includes('add to bag')
    );
  });
  if (btn) {
    btn.click();
    return 'added';
  }
  return 'not_found';
}

async function runInBackgroundTab(url, func, closeAfter = true) {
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
      func
    });

    const status = results?.[0]?.result;
    if (closeAfter) {
      await new Promise((r) => setTimeout(r, 700));
      await chrome.tabs.remove(tabId);
    }
    return status;
  } catch (err) {
    console.error('Background tab action failed:', url, err);
    if (tabId && closeAfter) {
      try { await chrome.tabs.remove(tabId); } catch (_) {}
    }
    return 'error';
  }
}

function renderCard(containerId, items, index, label, rowKey, scaleVal) {
  const el = document.getElementById(containerId);
  if (!el) return;

  if (!items || items.length === 0) {
    el.innerHTML = `<div class="empty-state">No matching ${label.toLowerCase()}.<br>Adjust your filters or save more items from ThredUp.</div>`;
    return;
  }

  const row = rowKey === 'tops' ? 'top' : 'bottom';
  const slots = [-2, -1, 0, 1, 2];

  const visibleSlots =
    items.length === 1
      ? [0]
      : items.length === 2
        ? [-1, 0]
        : items.length <= 4
          ? [-1, 0, 1]
          : slots;

  el.innerHTML = visibleSlots
    .map((offset) => {
      const itemIdx = (index + offset + items.length) % items.length;
      const item = items[itemIdx];
      const isActive = offset === 0;
      const soldClass = item.soldOut ? 'sold-out' : '';

      const brandHtml = item.brand
        ? `<span class="info-pill" title="${escapeHtml(item.brand)}">${escapeHtml(item.brand)}</span>`
        : '';
      const sizeHtml = item.size
        ? `<span class="info-pill size-pill">Size ${escapeHtml(item.size)}</span>`
        : '';
      const soldHtml = item.soldOut
        ? `<span class="info-pill sold-pill">Sold Out</span>`
        : '';

      return `
        <div class="card ${soldClass}" data-slot="${offset}" data-offset="${offset}">
          <div class="card-top-bar">
            <span>${label}</span>
            <div>
              <span class="counter">${itemIdx + 1} / ${items.length}</span>
              ${isActive ? `<button class="remove-btn" data-remove="${rowKey}" title="Remove this item from list">✕ Remove</button>` : ''}
            </div>
          </div>
          <div class="img-wrap">
            <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.title)}" style="transform: scale(${isActive ? scaleVal : 1});">
          </div>
          <div class="card-badges">
            ${sizeHtml}
            ${brandHtml}
            ${soldHtml}
          </div>
          <div class="card-meta">
            <span class="card-price">${escapeHtml(item.price || '—')}</span>
            ${isActive ? `<a class="card-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">View on ThredUp ↗</a>` : ''}
          </div>
        </div>
      `;
    })
    .join('');

  const removeBtn = el.querySelector('[data-remove]');
  if (removeBtn) {
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeCurrentItem(rowKey);
    });
  }

  el.querySelectorAll('.card[data-offset]').forEach((card) => {
    const offset = Number(card.dataset.offset);
    if (offset !== 0) {
      card.addEventListener('click', () => step(row, offset));
    }
  });
}

function renderAll() {
  const fTops = getFilteredTops();
  const fBottoms = getFilteredBottoms();
  clampIndices(fTops, fBottoms);

  renderCard('top-card', fTops, topIndex, 'Top', 'tops', topScale);
  renderCard('bottom-card', fBottoms, bottomIndex, 'Bottom', 'bottoms', bottomScale);
  updateTotalPrice(fTops, fBottoms);
}

function renderBoardSelect() {
  const sel = document.getElementById('board-filter');
  if (!sel) return;
  sel.innerHTML = boards
    .map((b) => `<option value="${escapeHtml(b)}" ${b === activeBoard ? 'selected' : ''}>${escapeHtml(b)}</option>`)
    .join('');
}

function renderSavedOutfits() {
  renderBoardSelect();
  const listEl = document.getElementById('saved-list');
  const countEl = document.getElementById('saved-count');
  if (!listEl) return;

  const visibleOutfits = savedOutfits
    .map((combo, realIdx) => ({ combo, realIdx }))
    .filter(({ combo }) => activeBoard === 'All Outfits' || (combo.board || 'Favorites') === activeBoard);

  if (countEl) countEl.textContent = visibleOutfits.length;

  if (visibleOutfits.length === 0) {
    listEl.innerHTML = `<div class="empty-state" style="margin-top:20px;">No saved outfits in this board yet.<br>Click <strong>♥ Save Outfit</strong> (or press <strong>S</strong>).</div>`;
    return;
  }

  listEl.innerHTML = '';
  const assignableBoards = boards.filter((b) => b !== 'All Outfits');

  visibleOutfits.forEach(({ combo, realIdx }) => {
    const total = parsePrice(combo.top.price) + parsePrice(combo.bottom.price);
    const hasSold = Boolean(combo.top.soldOut || combo.bottom.soldOut);
    const currentBoard = combo.board || 'Favorites';

    const card = document.createElement('div');
    card.className = `saved-item ${hasSold ? 'has-sold' : ''}`;

    const topMeta = [combo.top.brand, combo.top.size ? `Sz ${combo.top.size}` : ''].filter(Boolean).join(' · ');
    const botMeta = [combo.bottom.brand, combo.bottom.size ? `Sz ${combo.bottom.size}` : ''].filter(Boolean).join(' · ');

    card.innerHTML = `
      <div class="saved-thumbs">
        <img src="${escapeHtml(combo.top.img)}" alt="Saved top">
        <img src="${escapeHtml(combo.bottom.img)}" alt="Saved bottom">
      </div>
      <div class="saved-meta-line">${escapeHtml(topMeta || 'Top')} / ${escapeHtml(botMeta || 'Bottom')}</div>
      <div class="saved-footer">
        <span class="saved-price">$${total.toFixed(2)}${hasSold ? ' · SOLD' : ''}</span>
        <select class="saved-board-select" data-idx="${realIdx}">
          ${assignableBoards.map((b) => `<option value="${escapeHtml(b)}" ${b === currentBoard ? 'selected' : ''}>${escapeHtml(b)}</option>`).join('')}
        </select>
        <button class="delete-combo" data-idx="${realIdx}">✕</button>
      </div>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.classList.contains('delete-combo') || e.target.classList.contains('saved-board-select')) return;
      const fTops = getFilteredTops();
      const fBottoms = getFilteredBottoms();
      const tIdx = fTops.findIndex((i) => i.url === combo.top.url);
      const bIdx = fBottoms.findIndex((i) => i.url === combo.bottom.url);
      if (tIdx !== -1) topIndex = tIdx;
      if (bIdx !== -1) bottomIndex = bIdx;
      renderAll();
      showToast('Loaded saved outfit');
    });

    card.querySelector('.saved-board-select').addEventListener('change', async (e) => {
      savedOutfits[realIdx].board = e.target.value;
      await chrome.storage.local.set({ savedOutfits });
      renderSavedOutfits();
    });

    card.querySelector('.delete-combo').addEventListener('click', async () => {
      savedOutfits.splice(realIdx, 1);
      await chrome.storage.local.set({ savedOutfits });
      renderSavedOutfits();
    });

    listEl.appendChild(card);
  });
}

function step(row, delta) {
  const fTops = getFilteredTops();
  const fBottoms = getFilteredBottoms();

  if (row === 'top' && fTops.length > 0) {
    topIndex = (topIndex + delta + fTops.length) % fTops.length;
    renderAll();
  } else if (row === 'bottom' && fBottoms.length > 0) {
    bottomIndex = (bottomIndex + delta + fBottoms.length) % fBottoms.length;
    renderAll();
  }
}

function shuffle() {
  const fTops = getFilteredTops();
  const fBottoms = getFilteredBottoms();
  if (fTops.length === 0 && fBottoms.length === 0) return;

  const maxAttempts = filters.maxTotal !== null ? 40 : 1;
  let foundWithinBudget = false;

  for (let i = 0; i < maxAttempts; i++) {
    const nextTop = !topLocked && fTops.length > 1 ? Math.floor(Math.random() * fTops.length) : topIndex;
    const nextBottom = !bottomLocked && fBottoms.length > 1 ? Math.floor(Math.random() * fBottoms.length) : bottomIndex;

    const total =
      (fTops[nextTop] ? parsePrice(fTops[nextTop].price) : 0) +
      (fBottoms[nextBottom] ? parsePrice(fBottoms[nextBottom].price) : 0);

    if (filters.maxTotal === null || total <= filters.maxTotal) {
      topIndex = nextTop;
      bottomIndex = nextBottom;
      foundWithinBudget = true;
      break;
    }
  }

  if (!foundWithinBudget) {
    if (!topLocked && fTops.length > 1) topIndex = Math.floor(Math.random() * fTops.length);
    if (!bottomLocked && fBottoms.length > 1) bottomIndex = Math.floor(Math.random() * fBottoms.length);
    showToast('No combo under Max Outfit $ — showing random');
  } else {
    showToast('Shuffled!');
  }

  renderAll();
}

async function saveCurrentOutfit() {
  const fTops = getFilteredTops();
  const fBottoms = getFilteredBottoms();
  const top = fTops[topIndex];
  const bottom = fBottoms[bottomIndex];

  if (!top || !bottom) {
    showToast('Save both a top and a bottom first');
    return;
  }

  const targetBoard = activeBoard === 'All Outfits' ? 'Favorites' : activeBoard;
  const exists = savedOutfits.some(
    (c) => c.top.url === top.url && c.bottom.url === bottom.url
  );

  if (!exists) {
    savedOutfits.unshift({ top, bottom, board: targetBoard });
    await chrome.storage.local.set({ savedOutfits });
    renderSavedOutfits();
  }

  showToast('Favoriting on ThredUp...');
  const [topRes, bottomRes] = await Promise.all([
    runInBackgroundTab(top.url, clickThredUpFavoriteButton),
    runInBackgroundTab(bottom.url, clickThredUpFavoriteButton)
  ]);

  if (topRes === 'not_found' || bottomRes === 'not_found') {
    showToast(`Saved to ${targetBoard} (heart button not found)`);
  } else if (topRes === 'error' || bottomRes === 'error') {
    showToast(`Saved to ${targetBoard} (error reaching ThredUp)`);
  } else {
    showToast(`Saved to ${targetBoard} & ThredUp Favorites! ♥`);
  }
}

async function removeCurrentItem(rowKey) {
  const fTops = getFilteredTops();
  const fBottoms = getFilteredBottoms();
  let removedUrl = null;

  if (rowKey === 'tops' && fTops[topIndex]) {
    removedUrl = fTops[topIndex].url;
    tops = tops.filter((i) => i.url !== removedUrl);
    await chrome.storage.local.set({ tops });
  } else if (rowKey === 'bottoms' && fBottoms[bottomIndex]) {
    removedUrl = fBottoms[bottomIndex].url;
    bottoms = bottoms.filter((i) => i.url !== removedUrl);
    await chrome.storage.local.set({ bottoms });
  }

  if (removedUrl && !dismissedUrls.includes(removedUrl)) {
    dismissedUrls.push(removedUrl);
    await chrome.storage.local.set({ dismissedUrls });
  }

  renderAll();
  showToast('Item removed');
}

async function checkCurrentStock() {
  const fTops = getFilteredTops();
  const fBottoms = getFilteredBottoms();
  const top = fTops[topIndex];
  const bottom = fBottoms[bottomIndex];
  if (!top && !bottom) return;

  showToast('Checking stock on ThredUp...');
  const [topSold, bottomSold] = await Promise.all([
    top ? runInBackgroundTab(top.url, checkIfSoldOutOnPage) : Promise.resolve(false),
    bottom ? runInBackgroundTab(bottom.url, checkIfSoldOutOnPage) : Promise.resolve(false)
  ]);

  if (top && topSold === true) {
    const t = tops.find((i) => i.url === top.url);
    if (t) t.soldOut = true;
    await chrome.storage.local.set({ tops });
  }
  if (bottom && bottomSold === true) {
    const b = bottoms.find((i) => i.url === bottom.url);
    if (b) b.soldOut = true;
    await chrome.storage.local.set({ bottoms });
  }

  renderAll();
  if (topSold === true || bottomSold === true) {
    showToast('Heads up: one or more items look sold out.');
  } else {
    showToast('Both items appear available!');
  }
}

async function cartHelper() {
  const fTops = getFilteredTops();
  const fBottoms = getFilteredBottoms();
  const top = fTops[topIndex];
  const bottom = fBottoms[bottomIndex];
  if (!top || !bottom) {
    showToast('Need both a top and bottom first');
    return;
  }

  showToast('Attempting to add both to ThredUp cart...');
  const [tRes, bRes] = await Promise.all([
    runInBackgroundTab(top.url, clickAddToCartButton, false),
    runInBackgroundTab(bottom.url, clickAddToCartButton, false)
  ]);

  if (tRes === 'added' && bRes === 'added') {
    showToast('Added both to cart! Tabs opened to review.');
  } else {
    showToast('Opened both tabs so you can add them to cart.');
  }
}

function buildOutfitShareText(top, bottom) {
  const total = parsePrice(top.price) + parsePrice(bottom.price);
  return [
    `SpinStyle Outfit ($${total.toFixed(2)} total)`,
    `Top: ${top.brand || 'Item'}${top.size ? ` (Size ${top.size})` : ''} — ${top.price || '—'}`,
    top.url,
    `Bottom: ${bottom.brand || 'Item'}${bottom.size ? ` (Size ${bottom.size})` : ''} — ${bottom.price || '—'}`,
    bottom.url
  ].join('\n');
}

async function shareCurrentOutfit() {
  const top = getFilteredTops()[topIndex];
  const bottom = getFilteredBottoms()[bottomIndex];
  if (!top || !bottom) {
    showToast('Select both a top and bottom first');
    return;
  }
  const text = buildOutfitShareText(top, bottom);
  try {
    await navigator.clipboard.writeText(text);
    showToast('Outfit details copied to clipboard!');
  } catch (_) {
    showToast('Could not copy to clipboard');
  }
}

function exportOutfitCard() {
  const top = getFilteredTops()[topIndex];
  const bottom = getFilteredBottoms()[bottomIndex];
  if (!top || !bottom) {
    showToast('Select both a top and bottom first');
    return;
  }
  const total = (parsePrice(top.price) + parsePrice(bottom.price)).toFixed(2);
  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>SpinStyle Outfit Card</title>
<style>
  body { font-family: system-ui, sans-serif; background: #f6f5f2; display: flex; justify-content: center; padding: 32px; color: #1c1c1c; }
  .card { background: #fff; border-radius: 18px; padding: 24px; max-width: 420px; width: 100%; box-shadow: 0 10px 30px rgba(0,0,0,0.08); text-align: center; }
  img { max-width: 240px; max-height: 240px; object-fit: contain; display: block; margin: 10px auto; }
  .meta { font-size: 13px; color: #555; margin-bottom: 12px; }
  .total { font-size: 18px; font-weight: 700; color: #0b6e4f; margin-top: 12px; }
  a { color: #0b6e4f; text-decoration: none; font-weight: 600; }
</style></head>
<body>
  <div class="card">
    <h2>SpinStyle Outfit</h2>
    <img src="${escapeHtml(top.img)}" alt="Top">
    <div class="meta"><strong>${escapeHtml(top.brand || 'Top')}</strong> ${top.size ? `· Size ${escapeHtml(top.size)}` : ''} · ${escapeHtml(top.price || '—')} · <a href="${escapeHtml(top.url)}" target="_blank">Link ↗</a></div>
    <img src="${escapeHtml(bottom.img)}" alt="Bottom">
    <div class="meta"><strong>${escapeHtml(bottom.brand || 'Bottom')}</strong> ${bottom.size ? `· Size ${escapeHtml(bottom.size)}` : ''} · ${escapeHtml(bottom.price || '—')} · <a href="${escapeHtml(bottom.url)}" target="_blank">Link ↗</a></div>
    <div class="total">Combined Total: $${total}</div>
  </div>
</body></html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `spinstyle-outfit-${Date.now()}.html`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Exported outfit card!');
}

// Mouse Wheel Scrolling over Tops or Bottoms wheels
function attachWheelScroll(elementId, row) {
  const el = document.getElementById(elementId);
  if (!el) return;
  let lastScrollTime = 0;

  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const now = Date.now();
      if (now - lastScrollTime < 60) return;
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
document.getElementById('check-sold-btn').addEventListener('click', checkCurrentStock);
document.getElementById('cart-btn').addEventListener('click', cartHelper);
document.getElementById('share-btn').addEventListener('click', shareCurrentOutfit);
document.getElementById('export-btn').addEventListener('click', exportOutfitCard);

// Lock Buttons
document.getElementById('lock-top-btn').addEventListener('click', (e) => {
  topLocked = !topLocked;
  e.target.classList.toggle('locked', topLocked);
  e.target.textContent = topLocked ? '🔒 Top Locked' : '🔓 Lock Top';
});

document.getElementById('lock-bottom-btn').addEventListener('click', (e) => {
  bottomLocked = !bottomLocked;
  e.target.classList.toggle('locked', bottomLocked);
  e.target.textContent = bottomLocked ? '🔒 Bottom Locked' : '🔓 Lock Bottom';
});

// Scale Sliders
document.getElementById('top-scale').addEventListener('input', (e) => {
  topScale = parseFloat(e.target.value) || 1;
  renderAll();
});

document.getElementById('bottom-scale').addEventListener('input', (e) => {
  bottomScale = parseFloat(e.target.value) || 1;
  renderAll();
});

// Color Swatches
function setActiveColorSwatch(color) {
  filters.color = color;
  document.querySelectorAll('#color-swatches .swatch-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.color === color);
  });
}

document.querySelectorAll('#color-swatches .swatch-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    setActiveColorSwatch(btn.dataset.color || 'all');
    topIndex = 0;
    bottomIndex = 0;
    renderAll();
  });
});

const parseOptionalNum = (val) => {
  const n = parseFloat(val);
  return !isNaN(n) && n >= 0 ? n : null;
};

document.getElementById('max-top-price').addEventListener('input', (e) => {
  filters.maxTop = parseOptionalNum(e.target.value);
  topIndex = 0;
  renderAll();
});

document.getElementById('max-bottom-price').addEventListener('input', (e) => {
  filters.maxBottom = parseOptionalNum(e.target.value);
  bottomIndex = 0;
  renderAll();
});

document.getElementById('max-total-price').addEventListener('input', (e) => {
  filters.maxTotal = parseOptionalNum(e.target.value);
  renderAll();
});

document.getElementById('reset-filters-btn').addEventListener('click', () => {
  filters = { color: 'all', maxTop: null, maxBottom: null, maxTotal: null };
  setActiveColorSwatch('all');
  document.getElementById('max-top-price').value = '';
  document.getElementById('max-bottom-price').value = '';
  document.getElementById('max-total-price').value = '';
  topIndex = 0;
  bottomIndex = 0;
  renderAll();
});

// Boards
document.getElementById('board-filter').addEventListener('change', (e) => {
  activeBoard = e.target.value;
  renderSavedOutfits();
});

document.getElementById('new-board-btn').addEventListener('click', async () => {
  const name = prompt('New outfit board name:');
  if (!name) return;
  const trimmed = name.trim();
  if (!trimmed || boards.includes(trimmed)) return;
  boards.push(trimmed);
  activeBoard = trimmed;
  await chrome.storage.local.set({ boards });
  renderSavedOutfits();
  showToast(`Created board "${trimmed}"`);
});

// Keyboard Shortcuts
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (e.key === 'ArrowLeft') step('top', -1);
  if (e.key === 'ArrowRight') step('top', 1);
  if (e.key.toLowerCase() === 'a') step('bottom', -1);
  if (e.key.toLowerCase() === 'd') step('bottom', 1);
  if (e.key.toLowerCase() === 'r') shuffle();
  if (e.key.toLowerCase() === 's') saveCurrentOutfit();
});

// Load Data
chrome.storage.local.get(['tops', 'bottoms', 'savedOutfits', 'dismissedUrls', 'boards'], (data) => {
  tops = data.tops || [];
  bottoms = data.bottoms || [];
  savedOutfits = data.savedOutfits || [];
  dismissedUrls = data.dismissedUrls || [];
  if (Array.isArray(data.boards) && data.boards.length > 0) {
    boards = data.boards;
  }
  renderAll();
  renderSavedOutfits();
});

// Live polling using shared scraper.js (supports mixed, single-category, and legacy payloads)
let isPolling = false;
async function pollThredUpTabs() {
  if (isPolling) return;
  isPolling = true;

  try {
    const tabs = await chrome.tabs.query({ url: '*://*.thredup.com/*' });
    const dismissedSet = new Set(dismissedUrls);

    for (const tab of tabs) {
      if (!tab.id) continue;
      let results;
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['scraper.js']
        });

        results = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => scrapeThredUpWithCategory()
        });
      } catch (_) {
        continue;
      }

      const payload = results?.[0]?.result;
      if (!payload) continue;

      let incomingTops = [];
      let incomingBottoms = [];

      if (Array.isArray(payload.tops)) incomingTops = payload.tops;
      if (Array.isArray(payload.bottoms)) incomingBottoms = payload.bottoms;

      // Safe fallback if a cached scraper.js returns legacy { category, items }
      if (Array.isArray(payload.items)) {
        if (payload.category === 'tops') incomingTops = payload.items;
        else if (payload.category === 'bottoms') incomingBottoms = payload.items;
      }

      let changed = false;

      if (incomingTops.length > 0) {
        const existingTopUrls = new Set(tops.map((i) => i.url));
        const newTops = incomingTops.filter(
          (i) => i && i.url && !existingTopUrls.has(i.url) && !dismissedSet.has(i.url)
        );
        if (newTops.length > 0) {
          tops = [...tops, ...newTops];
          await chrome.storage.local.set({ tops });
          changed = true;
        }
      }

      if (incomingBottoms.length > 0) {
        const existingBottomUrls = new Set(bottoms.map((i) => i.url));
        const newBottoms = incomingBottoms.filter(
          (i) => i && i.url && !existingBottomUrls.has(i.url) && !dismissedSet.has(i.url)
        );
        if (newBottoms.length > 0) {
          bottoms = [...bottoms, ...newBottoms];
          await chrome.storage.local.set({ bottoms });
          changed = true;
        }
      }

      if (changed) renderAll();
    }
  } finally {
    isPolling = false;
  }
}

setInterval(pollThredUpTabs, 1500);
pollThredUpTabs();