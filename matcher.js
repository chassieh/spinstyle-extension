let tops = [];
let bottoms = [];
let dresses = [];
let shoes = [];
let accessories = [];

let savedOutfits = [];
let dismissedUrls = [];
let boards = ['All Outfits', 'Favorites', 'Work', 'Weekend', 'Date Night'];
let activeBoard = 'All Outfits';
let activeMode = 'separates'; // 'separates' | 'dresses'
let sidebarCollapsed = false;

let topIndex = 0;
let bottomIndex = 0;
let dressIndex = 0;
let shoeIndex = 0;
let accIndex = 0;

let topLocked = false;
let bottomLocked = false;
let dressLocked = false;
let shoeLocked = false;
let accLocked = false;

let topScale = 1;
let bottomScale = 1;
let dressScale = 1;
let shoeScale = 1;
let accScale = 1;

let filters = {
  color: 'all',
  maxPrimary: null,   // Max Top $ (or Max Dress $)
  maxSecondary: null, // Max Bottom $ (or Max Shoe/Bag $)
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

function applySidebarState() {
  const sidebar = document.getElementById('saved-sidebar');
  const toggleBtn = document.getElementById('sidebar-toggle-btn');
  if (!sidebar || !toggleBtn) return;

  sidebar.classList.toggle('collapsed', sidebarCollapsed);
  toggleBtn.textContent = sidebarCollapsed ? '‹' : '›';
  toggleBtn.title = sidebarCollapsed ? 'Expand Saved Outfits' : 'Collapse Saved Outfits';
  toggleBtn.setAttribute(
    'aria-label',
    sidebarCollapsed ? 'Expand Saved Outfits' : 'Collapse Saved Outfits'
  );
}

function filterList(list, maxPrice) {
  return list.filter((item) => {
    if (filters.color !== 'all' && (item.color || '').toLowerCase() !== filters.color) {
      return false;
    }
    if (maxPrice !== null && parsePrice(item.price) > maxPrice) {
      return false;
    }
    return true;
  });
}

function getFilteredTops() { return filterList(tops, filters.maxPrimary); }
function getFilteredBottoms() { return filterList(bottoms, filters.maxSecondary); }
function getFilteredDresses() { return filterList(dresses, filters.maxPrimary); }
function getFilteredShoes() { return filterList(shoes, filters.maxSecondary); }
function getFilteredAccessories() { return filterList(accessories, filters.maxSecondary); }

function clampIndex(idx, len) {
  if (len === 0) return 0;
  if (idx >= len) return len - 1;
  if (idx < 0) return 0;
  return idx;
}

function updateTotalPrice() {
  let total = 0;
  let statusText = '';

  if (activeMode === 'separates') {
    const fTops = getFilteredTops();
    const fBottoms = getFilteredBottoms();
    total =
      (fTops[topIndex] ? parsePrice(fTops[topIndex].price) : 0) +
      (fBottoms[bottomIndex] ? parsePrice(fBottoms[bottomIndex].price) : 0);
    statusText = `Showing ${fTops.length}/${tops.length} tops · ${fBottoms.length}/${bottoms.length} bottoms`;
  } else {
    const fDresses = getFilteredDresses();
    const fShoes = getFilteredShoes();
    const fAcc = getFilteredAccessories();
    total =
      (fDresses[dressIndex] ? parsePrice(fDresses[dressIndex].price) : 0) +
      (fShoes[shoeIndex] ? parsePrice(fShoes[shoeIndex].price) : 0) +
      (fAcc[accIndex] ? parsePrice(fAcc[accIndex].price) : 0);
    statusText = `Showing ${fDresses.length}/${dresses.length} dresses · ${fShoes.length}/${shoes.length} shoes · ${fAcc.length}/${accessories.length} bags/acc`;
  }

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
  if (statusEl) statusEl.textContent = statusText;
}

function setMode(mode) {
  activeMode = mode === 'dresses' ? 'dresses' : 'separates';
  document.getElementById('stage-separates').classList.toggle('hidden', activeMode !== 'separates');
  document.getElementById('stage-dresses').classList.toggle('hidden', activeMode !== 'dresses');
  document.getElementById('mode-separates-btn').classList.toggle('active', activeMode === 'separates');
  document.getElementById('mode-dresses-btn').classList.toggle('active', activeMode === 'dresses');

  const pLabel = document.getElementById('max-primary-label');
  const sLabel = document.getElementById('max-secondary-label');
  if (activeMode === 'separates') {
    pLabel.textContent = 'Max Top $';
    sLabel.textContent = 'Max Bottom $';
  } else {
    pLabel.textContent = 'Max Dress $';
    sLabel.textContent = 'Max Shoe/Bag $';
  }

  renderAll();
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

function checkIfSoldOutOnPage() {
  const bodyText = (document.body.innerText || '').toLowerCase();
  const soldSignals = ['sold out', 'item has been sold', 'no longer available', 'this item sold'];
  return soldSignals.some((sig) => bodyText.includes(sig));
}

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

function renderCard(containerId, items, index, label, rowKey, scaleVal, compact = false) {
  const el = document.getElementById(containerId);
  if (!el) return;

  if (!items || items.length === 0) {
    el.innerHTML = `<div class="empty-state">No matching ${label.toLowerCase()}.<br>Adjust filters or browse ThredUp ${label.toLowerCase()}.</div>`;
    return;
  }

  const maxSlots = compact
    ? (items.length === 1 ? [0] : items.length === 2 ? [-1, 0] : [-1, 0, 1])
    : (items.length === 1 ? [0] : items.length === 2 ? [-1, 0] : items.length <= 4 ? [-1, 0, 1] : [-2, -1, 0, 1, 2]);

  el.innerHTML = maxSlots
    .map((offset) => {
      const itemIdx = (index + offset + items.length) % items.length;
      const item = items[itemIdx];
      const isActive = offset === 0;
      const soldClass = item.soldOut ? 'sold-out' : '';

      const brandHtml = item.brand
        ? `<span class="info-pill" title="${escapeHtml(item.brand)}">${escapeHtml(item.brand)}</span>`
        : '';
      const sizeHtml = item.size
        ? `<span class="info-pill size-pill">Sz ${escapeHtml(item.size)}</span>`
        : '';
      const soldHtml = item.soldOut
        ? `<span class="info-pill sold-pill">Sold</span>`
        : '';

      return `
        <div class="card ${soldClass}" data-slot="${offset}" data-offset="${offset}">
          <div class="card-top-bar">
            <span>${label}</span>
            <div>
              <span class="counter">${itemIdx + 1}/${items.length}</span>
              ${isActive ? `<button class="remove-btn" data-remove="${rowKey}" title="Remove this item">✕</button>` : ''}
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
            ${isActive ? `<a class="card-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">View ↗</a>` : ''}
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
      card.addEventListener('click', () => step(rowKey, offset));
    }
  });
}

function renderAll() {
  if (activeMode === 'separates') {
    const fTops = getFilteredTops();
    const fBottoms = getFilteredBottoms();
    topIndex = clampIndex(topIndex, fTops.length);
    bottomIndex = clampIndex(bottomIndex, fBottoms.length);
    renderCard('top-card', fTops, topIndex, 'Top', 'tops', topScale, false);
    renderCard('bottom-card', fBottoms, bottomIndex, 'Bottom', 'bottoms', bottomScale, false);
  } else {
    const fDresses = getFilteredDresses();
    const fShoes = getFilteredShoes();
    const fAcc = getFilteredAccessories();
    dressIndex = clampIndex(dressIndex, fDresses.length);
    shoeIndex = clampIndex(shoeIndex, fShoes.length);
    accIndex = clampIndex(accIndex, fAcc.length);
    renderCard('dress-card', fDresses, dressIndex, 'Dress', 'dresses', dressScale, false);
    renderCard('shoe-card', fShoes, shoeIndex, 'Shoes', 'shoes', shoeScale, true);
    renderCard('acc-card', fAcc, accIndex, 'Bags / Acc', 'accessories', accScale, true);
  }
  updateTotalPrice();
}

function renderBoardSelect() {
  const sel = document.getElementById('board-filter');
  if (!sel) return;
  sel.innerHTML = boards
    .map((b) => `<option value="${escapeHtml(b)}" ${b === activeBoard ? 'selected' : ''}>${escapeHtml(b)}</option>`)
    .join('');
}

function getComboItems(combo) {
  if (combo.mode === 'dresses' || combo.dress) {
    return [combo.dress, combo.shoe, combo.accessory].filter(Boolean);
  }
  return [combo.top, combo.bottom].filter(Boolean);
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
    const pieces = getComboItems(combo);
    const total = pieces.reduce((sum, p) => sum + parsePrice(p.price), 0);
    const hasSold = pieces.some((p) => Boolean(p.soldOut));
    const currentBoard = combo.board || 'Favorites';
    const isDress = combo.mode === 'dresses' || Boolean(combo.dress);

    const card = document.createElement('div');
    card.className = `saved-item ${hasSold ? 'has-sold' : ''}`;

    const thumbsHtml = pieces
      .map((p) => `<img src="${escapeHtml(p.img)}" alt="Saved item">`)
      .join('');

    const metaText = pieces
      .map((p) => p.brand || (isDress ? 'Piece' : 'Item'))
      .join(' / ');

    card.innerHTML = `
      <div class="saved-thumbs">${thumbsHtml}</div>
      <div class="saved-meta-line">${escapeHtml(metaText)}</div>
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
      if (isDress) {
        setMode('dresses');
        if (combo.dress) {
          const idx = getFilteredDresses().findIndex((i) => i.url === combo.dress.url);
          if (idx !== -1) dressIndex = idx;
        }
        if (combo.shoe) {
          const idx = getFilteredShoes().findIndex((i) => i.url === combo.shoe.url);
          if (idx !== -1) shoeIndex = idx;
        }
        if (combo.accessory) {
          const idx = getFilteredAccessories().findIndex((i) => i.url === combo.accessory.url);
          if (idx !== -1) accIndex = idx;
        }
      } else {
        setMode('separates');
        if (combo.top) {
          const idx = getFilteredTops().findIndex((i) => i.url === combo.top.url);
          if (idx !== -1) topIndex = idx;
        }
        if (combo.bottom) {
          const idx = getFilteredBottoms().findIndex((i) => i.url === combo.bottom.url);
          if (idx !== -1) bottomIndex = idx;
        }
      }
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

function step(rowKey, delta) {
  if (rowKey === 'tops' || rowKey === 'top') {
    const len = getFilteredTops().length;
    if (len > 0) { topIndex = (topIndex + delta + len) % len; renderAll(); }
  } else if (rowKey === 'bottoms' || rowKey === 'bottom') {
    const len = getFilteredBottoms().length;
    if (len > 0) { bottomIndex = (bottomIndex + delta + len) % len; renderAll(); }
  } else if (rowKey === 'dresses' || rowKey === 'dress') {
    const len = getFilteredDresses().length;
    if (len > 0) { dressIndex = (dressIndex + delta + len) % len; renderAll(); }
  } else if (rowKey === 'shoes' || rowKey === 'shoe') {
    const len = getFilteredShoes().length;
    if (len > 0) { shoeIndex = (shoeIndex + delta + len) % len; renderAll(); }
  } else if (rowKey === 'accessories' || rowKey === 'acc') {
    const len = getFilteredAccessories().length;
    if (len > 0) { accIndex = (accIndex + delta + len) % len; renderAll(); }
  }
}

function shuffle() {
  const maxAttempts = filters.maxTotal !== null ? 40 : 1;
  let foundWithinBudget = false;

  if (activeMode === 'separates') {
    const fTops = getFilteredTops();
    const fBottoms = getFilteredBottoms();
    if (!fTops.length && !fBottoms.length) return;

    for (let i = 0; i < maxAttempts; i++) {
      const nT = !topLocked && fTops.length > 1 ? Math.floor(Math.random() * fTops.length) : topIndex;
      const nB = !bottomLocked && fBottoms.length > 1 ? Math.floor(Math.random() * fBottoms.length) : bottomIndex;
      const total =
        (fTops[nT] ? parsePrice(fTops[nT].price) : 0) +
        (fBottoms[nB] ? parsePrice(fBottoms[nB].price) : 0);

      if (filters.maxTotal === null || total <= filters.maxTotal) {
        topIndex = nT;
        bottomIndex = nB;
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
  } else {
    const fDresses = getFilteredDresses();
    const fShoes = getFilteredShoes();
    const fAcc = getFilteredAccessories();
    if (!fDresses.length && !fShoes.length && !fAcc.length) return;

    for (let i = 0; i < maxAttempts; i++) {
      const nD = !dressLocked && fDresses.length > 1 ? Math.floor(Math.random() * fDresses.length) : dressIndex;
      const nS = !shoeLocked && fShoes.length > 1 ? Math.floor(Math.random() * fShoes.length) : shoeIndex;
      const nA = !accLocked && fAcc.length > 1 ? Math.floor(Math.random() * fAcc.length) : accIndex;
      const total =
        (fDresses[nD] ? parsePrice(fDresses[nD].price) : 0) +
        (fShoes[nS] ? parsePrice(fShoes[nS].price) : 0) +
        (fAcc[nA] ? parsePrice(fAcc[nA].price) : 0);

      if (filters.maxTotal === null || total <= filters.maxTotal) {
        dressIndex = nD;
        shoeIndex = nS;
        accIndex = nA;
        foundWithinBudget = true;
        break;
      }
    }
    if (!foundWithinBudget) {
      if (!dressLocked && fDresses.length > 1) dressIndex = Math.floor(Math.random() * fDresses.length);
      if (!shoeLocked && fShoes.length > 1) shoeIndex = Math.floor(Math.random() * fShoes.length);
      if (!accLocked && fAcc.length > 1) accIndex = Math.floor(Math.random() * fAcc.length);
      showToast('No combo under Max Outfit $ — showing random');
    } else {
      showToast('Shuffled!');
    }
  }

  renderAll();
}

function getCurrentPieces() {
  if (activeMode === 'separates') {
    const top = getFilteredTops()[topIndex];
    const bottom = getFilteredBottoms()[bottomIndex];
    return [
      top ? { key: 'tops', label: 'Top', item: top } : null,
      bottom ? { key: 'bottoms', label: 'Bottom', item: bottom } : null
    ].filter(Boolean);
  }
  const dress = getFilteredDresses()[dressIndex];
  const shoe = getFilteredShoes()[shoeIndex];
  const acc = getFilteredAccessories()[accIndex];
  return [
    dress ? { key: 'dresses', label: 'Dress', item: dress } : null,
    shoe ? { key: 'shoes', label: 'Shoes', item: shoe } : null,
    acc ? { key: 'accessories', label: 'Bag/Acc', item: acc } : null
  ].filter(Boolean);
}

async function saveCurrentOutfit() {
  const targetBoard = activeBoard === 'All Outfits' ? 'Favorites' : activeBoard;

  if (activeMode === 'separates') {
    const top = getFilteredTops()[topIndex];
    const bottom = getFilteredBottoms()[bottomIndex];
    if (!top || !bottom) {
      showToast('Save both a top and a bottom first');
      return;
    }
    const exists = savedOutfits.some(
      (c) => c.top?.url === top.url && c.bottom?.url === bottom.url
    );
    if (!exists) {
      savedOutfits.unshift({ mode: 'separates', top, bottom, board: targetBoard });
      await chrome.storage.local.set({ savedOutfits });
      renderSavedOutfits();
    }
    showToast('Favoriting on ThredUp...');
    const results = await Promise.all([
      runInBackgroundTab(top.url, clickThredUpFavoriteButton),
      runInBackgroundTab(bottom.url, clickThredUpFavoriteButton)
    ]);
    if (results.includes('not_found')) showToast(`Saved to ${targetBoard} (heart not found)`);
    else if (results.includes('error')) showToast(`Saved to ${targetBoard} (error reaching ThredUp)`);
    else showToast(`Saved to ${targetBoard} & ThredUp Favorites! ♥`);
  } else {
    const dress = getFilteredDresses()[dressIndex] || null;
    const shoe = getFilteredShoes()[shoeIndex] || null;
    const accessory = getFilteredAccessories()[accIndex] || null;
    const pieces = [dress, shoe, accessory].filter(Boolean);
    if (pieces.length === 0) {
      showToast('Load at least one dress, shoe, or bag first');
      return;
    }
    const exists = savedOutfits.some(
      (c) =>
        c.mode === 'dresses' &&
        (c.dress?.url || '') === (dress?.url || '') &&
        (c.shoe?.url || '') === (shoe?.url || '') &&
        (c.accessory?.url || '') === (accessory?.url || '')
    );
    if (!exists) {
      savedOutfits.unshift({ mode: 'dresses', dress, shoe, accessory, board: targetBoard });
      await chrome.storage.local.set({ savedOutfits });
      renderSavedOutfits();
    }
    showToast('Favoriting on ThredUp...');
    const results = await Promise.all(
      pieces.map((p) => runInBackgroundTab(p.url, clickThredUpFavoriteButton))
    );
    if (results.includes('not_found')) showToast(`Saved to ${targetBoard} (heart not found)`);
    else if (results.includes('error')) showToast(`Saved to ${targetBoard} (error reaching ThredUp)`);
    else showToast(`Saved to ${targetBoard} & ThredUp Favorites! ♥`);
  }
}

async function removeCurrentItem(rowKey) {
  let removedUrl = null;
  const map = {
    tops: { get: () => getFilteredTops()[topIndex], set: (u) => { tops = tops.filter((i) => i.url !== u); return chrome.storage.local.set({ tops }); } },
    bottoms: { get: () => getFilteredBottoms()[bottomIndex], set: (u) => { bottoms = bottoms.filter((i) => i.url !== u); return chrome.storage.local.set({ bottoms }); } },
    dresses: { get: () => getFilteredDresses()[dressIndex], set: (u) => { dresses = dresses.filter((i) => i.url !== u); return chrome.storage.local.set({ dresses }); } },
    shoes: { get: () => getFilteredShoes()[shoeIndex], set: (u) => { shoes = shoes.filter((i) => i.url !== u); return chrome.storage.local.set({ shoes }); } },
    accessories: { get: () => getFilteredAccessories()[accIndex], set: (u) => { accessories = accessories.filter((i) => i.url !== u); return chrome.storage.local.set({ accessories }); } }
  };

  const entry = map[rowKey];
  if (!entry) return;
  const item = entry.get();
  if (item) {
    removedUrl = item.url;
    await entry.set(removedUrl);
  }

  if (removedUrl && !dismissedUrls.includes(removedUrl)) {
    dismissedUrls.push(removedUrl);
    await chrome.storage.local.set({ dismissedUrls });
  }

  renderAll();
  showToast('Item removed');
}

async function checkCurrentStock() {
  const pieces = getCurrentPieces();
  if (pieces.length === 0) return;

  showToast('Checking stock on ThredUp...');
  const results = await Promise.all(
    pieces.map((p) => runInBackgroundTab(p.item.url, checkIfSoldOutOnPage))
  );

  const listMap = { tops, bottoms, dresses, shoes, accessories };
  let anySold = false;
  const changedKeys = new Set();

  pieces.forEach((p, idx) => {
    if (results[idx] === true) {
      anySold = true;
      const found = listMap[p.key].find((i) => i.url === p.item.url);
      if (found) {
        found.soldOut = true;
        changedKeys.add(p.key);
      }
    }
  });

  if (changedKeys.size > 0) {
    const payload = {};
    changedKeys.forEach((k) => { payload[k] = listMap[k]; });
    await chrome.storage.local.set(payload);
  }

  renderAll();
  showToast(anySold ? 'Heads up: one or more items look sold out.' : 'All displayed items appear available!');
}

async function cartHelper() {
  const pieces = getCurrentPieces();
  if (pieces.length === 0) {
    showToast('No items loaded yet');
    return;
  }

  showToast('Attempting to add items to ThredUp cart...');
  const results = await Promise.all(
    pieces.map((p) => runInBackgroundTab(p.item.url, clickAddToCartButton, false))
  );

  if (results.every((r) => r === 'added')) {
    showToast('Added all items to cart! Tabs opened to review.');
  } else {
    showToast('Opened tabs so you can add them to cart.');
  }
}

async function shareCurrentOutfit() {
  const pieces = getCurrentPieces();
  if (pieces.length === 0) {
    showToast('Select items first');
    return;
  }
  const total = pieces.reduce((sum, p) => sum + parsePrice(p.item.price), 0);
  const lines = [`SpinStyle Outfit ($${total.toFixed(2)} total)`];
  pieces.forEach((p) => {
    lines.push(`${p.label}: ${p.item.brand || 'Item'}${p.item.size ? ` (Size ${p.item.size})` : ''} — ${p.item.price || '—'}`);
    lines.push(p.item.url);
  });

  try {
    await navigator.clipboard.writeText(lines.join('\n'));
    showToast('Outfit details copied to clipboard!');
  } catch (_) {
    showToast('Could not copy to clipboard');
  }
}

function exportOutfitCard() {
  const pieces = getCurrentPieces();
  if (pieces.length === 0) {
    showToast('Select items first');
    return;
  }
  const total = pieces.reduce((sum, p) => sum + parsePrice(p.item.price), 0).toFixed(2);
  const itemsHtml = pieces
    .map(
      (p) => `
    <img src="${escapeHtml(p.item.img)}" alt="${escapeHtml(p.label)}">
    <div class="meta"><strong>${escapeHtml(p.item.brand || p.label)}</strong> ${p.item.size ? `· Size ${escapeHtml(p.item.size)}` : ''} · ${escapeHtml(p.item.price || '—')} · <a href="${escapeHtml(p.item.url)}" target="_blank">Link ↗</a></div>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>SpinStyle Outfit Card</title>
<style>
  body { font-family: system-ui, sans-serif; background: #f6f5f2; display: flex; justify-content: center; padding: 32px; color: #1c1c1c; }
  .card { background: #fff; border-radius: 18px; padding: 24px; max-width: 420px; width: 100%; box-shadow: 0 10px 30px rgba(0,0,0,0.08); text-align: center; }
  img { max-width: 220px; max-height: 220px; object-fit: contain; display: block; margin: 10px auto; }
  .meta { font-size: 13px; color: #555; margin-bottom: 12px; }
  .total { font-size: 18px; font-weight: 700; color: #0b6e4f; margin-top: 12px; }
  a { color: #0b6e4f; text-decoration: none; font-weight: 600; }
</style></head>
<body>
  <div class="card">
    <h2>SpinStyle Outfit</h2>
    ${itemsHtml}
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

function attachWheelScroll(elementId, rowKey) {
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
      if (delta > 0) step(rowKey, 1);
      else if (delta < 0) step(rowKey, -1);
    },
    { passive: false }
  );
}

attachWheelScroll('top-card', 'tops');
attachWheelScroll('bottom-card', 'bottoms');
attachWheelScroll('dress-card', 'dresses');
attachWheelScroll('shoe-card', 'shoes');
attachWheelScroll('acc-card', 'accessories');

// Sidebar Collapse Toggle
const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
if (sidebarToggleBtn) {
  sidebarToggleBtn.addEventListener('click', async () => {
    sidebarCollapsed = !sidebarCollapsed;
    applySidebarState();
    await chrome.storage.local.set({ sidebarCollapsed });
  });
}

// Mode Toggle
document.getElementById('mode-separates-btn').addEventListener('click', () => setMode('separates'));
document.getElementById('mode-dresses-btn').addEventListener('click', () => setMode('dresses'));

// Button Listeners
document.getElementById('top-prev').addEventListener('click', () => step('tops', -1));
document.getElementById('top-next').addEventListener('click', () => step('tops', 1));
document.getElementById('bottom-prev').addEventListener('click', () => step('bottoms', -1));
document.getElementById('bottom-next').addEventListener('click', () => step('bottoms', 1));
document.getElementById('dress-prev').addEventListener('click', () => step('dresses', -1));
document.getElementById('dress-next').addEventListener('click', () => step('dresses', 1));
document.getElementById('shoe-prev').addEventListener('click', () => step('shoes', -1));
document.getElementById('shoe-next').addEventListener('click', () => step('shoes', 1));
document.getElementById('acc-prev').addEventListener('click', () => step('accessories', -1));
document.getElementById('acc-next').addEventListener('click', () => step('accessories', 1));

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
document.getElementById('lock-dress-btn').addEventListener('click', (e) => {
  dressLocked = !dressLocked;
  e.target.classList.toggle('locked', dressLocked);
  e.target.textContent = dressLocked ? '🔒 Dress Locked' : '🔓 Lock Dress';
});
document.getElementById('lock-shoe-btn').addEventListener('click', (e) => {
  shoeLocked = !shoeLocked;
  e.target.classList.toggle('locked', shoeLocked);
  e.target.textContent = shoeLocked ? '🔒 Shoes Locked' : '🔓 Lock Shoes';
});
document.getElementById('lock-acc-btn').addEventListener('click', (e) => {
  accLocked = !accLocked;
  e.target.classList.toggle('locked', accLocked);
  e.target.textContent = accLocked ? '🔒 Bag/Acc Locked' : '🔓 Lock Bag/Acc';
});

// Scale Sliders
document.getElementById('top-scale').addEventListener('input', (e) => { topScale = parseFloat(e.target.value) || 1; renderAll(); });
document.getElementById('bottom-scale').addEventListener('input', (e) => { bottomScale = parseFloat(e.target.value) || 1; renderAll(); });
document.getElementById('dress-scale').addEventListener('input', (e) => { dressScale = parseFloat(e.target.value) || 1; renderAll(); });
document.getElementById('shoe-scale').addEventListener('input', (e) => { shoeScale = parseFloat(e.target.value) || 1; renderAll(); });
document.getElementById('acc-scale').addEventListener('input', (e) => { accScale = parseFloat(e.target.value) || 1; renderAll(); });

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
    topIndex = 0; bottomIndex = 0; dressIndex = 0; shoeIndex = 0; accIndex = 0;
    renderAll();
  });
});

const parseOptionalNum = (val) => {
  const n = parseFloat(val);
  return !isNaN(n) && n >= 0 ? n : null;
};

document.getElementById('max-top-price').addEventListener('input', (e) => {
  filters.maxPrimary = parseOptionalNum(e.target.value);
  topIndex = 0; dressIndex = 0;
  renderAll();
});

document.getElementById('max-bottom-price').addEventListener('input', (e) => {
  filters.maxSecondary = parseOptionalNum(e.target.value);
  bottomIndex = 0; shoeIndex = 0; accIndex = 0;
  renderAll();
});

document.getElementById('max-total-price').addEventListener('input', (e) => {
  filters.maxTotal = parseOptionalNum(e.target.value);
  renderAll();
});

document.getElementById('reset-filters-btn').addEventListener('click', () => {
  filters = { color: 'all', maxPrimary: null, maxSecondary: null, maxTotal: null };
  setActiveColorSwatch('all');
  document.getElementById('max-top-price').value = '';
  document.getElementById('max-bottom-price').value = '';
  document.getElementById('max-total-price').value = '';
  topIndex = 0; bottomIndex = 0; dressIndex = 0; shoeIndex = 0; accIndex = 0;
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
  const k = e.key.toLowerCase();

  if (activeMode === 'separates') {
    if (e.key === 'ArrowLeft') step('tops', -1);
    if (e.key === 'ArrowRight') step('tops', 1);
    if (k === 'a') step('bottoms', -1);
    if (k === 'd') step('bottoms', 1);
  } else {
    if (e.key === 'ArrowLeft') step('dresses', -1);
    if (e.key === 'ArrowRight') step('dresses', 1);
    if (k === 'a') step('shoes', -1);
    if (k === 'd') step('shoes', 1);
    if (k === 'z') step('accessories', -1);
    if (k === 'c') step('accessories', 1);
  }

  if (k === 'r') shuffle();
  if (k === 's') saveCurrentOutfit();
});

// Load Data
chrome.storage.local.get(
  ['tops', 'bottoms', 'dresses', 'shoes', 'accessories', 'savedOutfits', 'dismissedUrls', 'boards', 'sidebarCollapsed'],
  (data) => {
    tops = data.tops || [];
    bottoms = data.bottoms || [];
    dresses = data.dresses || [];
    shoes = data.shoes || [];
    accessories = data.accessories || [];
    savedOutfits = data.savedOutfits || [];
    dismissedUrls = data.dismissedUrls || [];
    if (Array.isArray(data.boards) && data.boards.length > 0) {
      boards = data.boards;
    }
    sidebarCollapsed = Boolean(data.sidebarCollapsed);
    applySidebarState();
    renderAll();
    renderSavedOutfits();
  }
);

// Live polling across all 5 categories
let isPolling = false;
async function pollThredUpTabs() {
  if (isPolling) return;
  isPolling = true;

  try {
    const tabs = await chrome.tabs.query({ url: '*://*.thredup.com/*' });
    const dismissedSet = new Set(dismissedUrls);

    const mergeInto = async (key, currentArr, incomingArr) => {
      if (!Array.isArray(incomingArr) || incomingArr.length === 0) return currentArr;
      const existingUrls = new Set(currentArr.map((i) => i.url));
      const fresh = incomingArr.filter(
        (i) => i && i.url && !existingUrls.has(i.url) && !dismissedSet.has(i.url)
      );
      if (fresh.length === 0) return currentArr;
      const merged = [...currentArr, ...fresh];
      await chrome.storage.local.set({ [key]: merged });
      return merged;
    };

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

      const prevCounts = `${tops.length},${bottoms.length},${dresses.length},${shoes.length},${accessories.length}`;

      tops = await mergeInto('tops', tops, payload.tops);
      bottoms = await mergeInto('bottoms', bottoms, payload.bottoms);
      dresses = await mergeInto('dresses', dresses, payload.dresses);
      shoes = await mergeInto('shoes', shoes, payload.shoes);
      accessories = await mergeInto('accessories', accessories, payload.accessories);

      const newCounts = `${tops.length},${bottoms.length},${dresses.length},${shoes.length},${accessories.length}`;
      if (newCounts !== prevCounts) renderAll();
    }
  } finally {
    isPolling = false;
  }
}

setInterval(pollThredUpTabs, 1500);
pollThredUpTabs();