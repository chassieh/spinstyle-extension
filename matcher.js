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
let darkMode = false;
let colorHarmonyOn = false;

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

// Tracks which items are currently flipped to their back/alternate image (keyed by item URL)
const flippedUrls = new Set();

// Tracks items whose images completely failed to load (keyed by item URL)
const brokenUrls = new Set();

// Undo stack for removed items: [{ rowKey, item, index }]
const undoStack = [];

// Shuffle History Stack (up to 20 snapshots)
const shuffleHistory = [];
let shuffleHistoryPos = -1;

// Auto-Shuffle Slideshow timer
let slideshowTimer = null;

// Color Harmony map
const COLOR_HARMONY = {
  black: ['black', 'white', 'cream', 'gray', 'red', 'pink', 'blue', 'green', 'yellow', 'orange', 'purple', 'brown'],
  white: ['black', 'white', 'cream', 'gray', 'blue', 'green', 'red', 'pink', 'brown', 'yellow', 'orange', 'purple'],
  cream: ['cream', 'brown', 'black', 'white', 'blue', 'green', 'orange', 'red', 'pink'],
  gray: ['gray', 'black', 'white', 'blue', 'pink', 'red', 'purple', 'green'],
  brown: ['brown', 'cream', 'white', 'black', 'blue', 'green', 'orange', 'yellow'],
  red: ['red', 'black', 'white', 'cream', 'blue', 'gray'],
  pink: ['pink', 'white', 'cream', 'black', 'gray', 'blue', 'green'],
  orange: ['orange', 'cream', 'white', 'black', 'blue', 'brown', 'green'],
  yellow: ['yellow', 'white', 'cream', 'black', 'blue', 'gray', 'brown'],
  green: ['green', 'cream', 'white', 'black', 'brown', 'blue', 'pink'],
  blue: ['blue', 'white', 'cream', 'black', 'gray', 'brown', 'red', 'yellow', 'orange', 'pink'],
  purple: ['purple', 'white', 'black', 'gray', 'cream', 'pink', 'blue']
};

let filters = {
  color: 'all',
  brand: '',
  size: 'all',
  sort: 'newest', // 'newest' | 'price-asc' | 'price-desc' | 'brand-asc'
  maxPrimary: null,   // Max Top $ (or Max Dress $)
  maxSecondary: null, // Max Bottom $ (or Max Shoe/Bag $)
  maxTotal: null
};

function isPlaceholderUrl(src) {
  if (!src) return true;
  const s = String(src).toLowerCase();
  return (
    s.startsWith('data:') ||
    s.endsWith('.svg') ||
    s.endsWith('.gif') ||
    /(spinner|loading|loader|placeholder|blank|pixel|spacer|lazy)/i.test(s)
  );
}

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

function applyDarkMode() {
  document.body.classList.toggle('dark-mode', darkMode);
  const btn = document.getElementById('dark-mode-btn');
  if (btn) {
    btn.textContent = darkMode ? '☀️' : '🌙';
    btn.title = darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode';
  }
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

function updateUndoButton() {
  const btn = document.getElementById('undo-remove-btn');
  if (btn) {
    btn.disabled = undoStack.length === 0;
  }
}

function updateHistoryButtons() {
  const prevBtn = document.getElementById('hist-prev-btn');
  const nextBtn = document.getElementById('hist-next-btn');
  if (prevBtn) prevBtn.disabled = shuffleHistoryPos <= 0;
  if (nextBtn) nextBtn.disabled = shuffleHistoryPos < 0 || shuffleHistoryPos >= shuffleHistory.length - 1;
}

function pushShuffleHistory() {
  const snap = {
    mode: activeMode,
    topIndex,
    bottomIndex,
    dressIndex,
    shoeIndex,
    accIndex
  };
  if (shuffleHistoryPos < shuffleHistory.length - 1) {
    shuffleHistory.splice(shuffleHistoryPos + 1);
  }
  shuffleHistory.push(snap);
  if (shuffleHistory.length > 20) shuffleHistory.shift();
  shuffleHistoryPos = shuffleHistory.length - 1;
  updateHistoryButtons();
}

function restoreHistorySnapshot(pos) {
  if (pos < 0 || pos >= shuffleHistory.length) return;
  shuffleHistoryPos = pos;
  const snap = shuffleHistory[pos];
  if (snap.mode !== activeMode) setMode(snap.mode);
  topIndex = snap.topIndex;
  bottomIndex = snap.bottomIndex;
  dressIndex = snap.dressIndex;
  shoeIndex = snap.shoeIndex;
  accIndex = snap.accIndex;
  renderAll();
  updateHistoryButtons();
}

function getAnchorColorForHarmony() {
  if (!colorHarmonyOn) return null;
  if (activeMode === 'separates') {
    if (topLocked && tops[topIndex]?.color) return tops[topIndex].color.toLowerCase();
    if (bottomLocked && bottoms[bottomIndex]?.color) return bottoms[bottomIndex].color.toLowerCase();
    if (tops[topIndex]?.color) return tops[topIndex].color.toLowerCase();
  } else {
    if (dressLocked && dresses[dressIndex]?.color) return dresses[dressIndex].color.toLowerCase();
    if (dresses[dressIndex]?.color) return dresses[dressIndex].color.toLowerCase();
  }
  return null;
}

function populateSizeDropdown() {
  const sel = document.getElementById('size-filter');
  if (!sel) return;

  const currentVal = filters.size;
  const allItems = [...tops, ...bottoms, ...dresses, ...shoes, ...accessories];
  const uniqueSizes = Array.from(
    new Set(allItems.map((i) => (i.size || '').trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

  sel.innerHTML =
    `<option value="all">All</option>` +
    uniqueSizes
      .map(
        (s) =>
          `<option value="${escapeHtml(s.toLowerCase())}" ${
            s.toLowerCase() === currentVal ? 'selected' : ''
          }>${escapeHtml(s)}</option>`
      )
      .join('');
}

function filterAndSortList(list, maxPrice, skipHarmony = false) {
  const brandQuery = (filters.brand || '').trim().toLowerCase();
  const anchorColor = skipHarmony ? null : getAnchorColorForHarmony();
  const allowedHarmony = anchorColor && COLOR_HARMONY[anchorColor] ? COLOR_HARMONY[anchorColor] : null;

  let out = list.filter((item) => {
    if (!item || brokenUrls.has(item.url)) return false;
    if (isPlaceholderUrl(item.img) && isPlaceholderUrl(item.img2)) return false;
    if (filters.color !== 'all' && (item.color || '').toLowerCase() !== filters.color) {
      return false;
    }
    if (allowedHarmony && item.color && !allowedHarmony.includes(item.color.toLowerCase())) {
      return false;
    }
    if (brandQuery && !(item.brand || '').toLowerCase().includes(brandQuery)) {
      return false;
    }
    if (filters.size !== 'all' && (item.size || '').trim().toLowerCase() !== filters.size) {
      return false;
    }
    if (maxPrice !== null && parsePrice(item.price) > maxPrice) {
      return false;
    }
    return true;
  });

  if (filters.sort === 'price-asc') {
    out = [...out].sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
  } else if (filters.sort === 'price-desc') {
    out = [...out].sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
  } else if (filters.sort === 'brand-asc') {
    out = [...out].sort((a, b) =>
      (a.brand || 'zzz').localeCompare(b.brand || 'zzz', undefined, { sensitivity: 'base' })
    );
  }
  return out;
}

function getFilteredTops() { return filterAndSortList(tops, filters.maxPrimary, topLocked || !bottomLocked); }
function getFilteredBottoms() { return filterAndSortList(bottoms, filters.maxSecondary, bottomLocked); }
function getFilteredDresses() { return filterAndSortList(dresses, filters.maxPrimary, true); }
function getFilteredShoes() { return filterAndSortList(shoes, filters.maxSecondary, shoeLocked); }
function getFilteredAccessories() { return filterAndSortList(accessories, filters.maxSecondary, accLocked); }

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

// Modal helpers
function openModal(title, htmlContent) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = htmlContent;
  document.getElementById('studio-modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('studio-modal').classList.add('hidden');
}

// 1. Tuck / Layer / Silhouette Studio View (Drag & Drop)
function openStudioView() {
  const pieces = getCurrentPieces();
  if (pieces.length === 0) {
    showToast('Load items first');
    return;
  }

  const positions = [
    { left: 320, top: 30, z: 3 },
    { left: 320, top: 230, z: 2 },
    { left: 560, top: 180, z: 4 }
  ];

  const html = `
    <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
      Drag garments to tuck, layer, or overlap silhouettes. Click any piece to bring it forward.
    </div>
    <div class="studio-canvas" id="studio-canvas">
      ${pieces
        .map((p, i) => {
          const pos = positions[i] || { left: 100 + i * 80, top: 100, z: i + 1 };
          return `
            <div class="studio-piece" style="left:${pos.left}px;top:${pos.top}px;z-index:${pos.z};">
              <img src="${escapeHtml(p.item.img)}" alt="${escapeHtml(p.label)}">
              <span class="studio-piece-label">${escapeHtml(p.label)} · ${escapeHtml(p.item.price || '')}</span>
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  openModal('Studio View — Tuck & Layer', html);

  const canvas = document.getElementById('studio-canvas');
  let topZ = 10;
  canvas.querySelectorAll('.studio-piece').forEach((el) => {
    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;

    el.addEventListener('pointerdown', (e) => {
      dragging = true;
      topZ++;
      el.style.zIndex = topZ;
      const rect = el.getBoundingClientRect();
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      el.setPointerCapture(e.pointerId);
    });

    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const cRect = canvas.getBoundingClientRect();
      el.style.left = `${e.clientX - cRect.left - offsetX}px`;
      el.style.top = `${e.clientY - cRect.top - offsetY}px`;
    });

    el.addEventListener('pointerup', () => {
      dragging = false;
    });
  });
}

// 2. Build Around One Hero Piece (2x2 Mini Lookbook Grid)
function openHeroLookbook(rowKey) {
  const pieces = getCurrentPieces();
  const heroEntry = pieces.find((p) => p.key === rowKey);
  if (!heroEntry) return;

  const hero = heroEntry.item;
  const otherList =
    activeMode === 'separates'
      ? rowKey === 'tops' ? getFilteredBottoms() : getFilteredTops()
      : rowKey === 'dresses' ? getFilteredShoes() : getFilteredDresses();

  if (otherList.length === 0) {
    showToast('Need items in the pairing row to build a lookbook');
    return;
  }

  const picks = [];
  const shuffled = [...otherList].sort(() => Math.random() - 0.5);
  for (let i = 0; i < Math.min(4, shuffled.length); i++) {
    picks.push(shuffled[i]);
  }

  const html = `
    <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">
      4 pairings built around <strong>${escapeHtml(hero.brand || heroEntry.label)}</strong>. Click any card to load it.
    </div>
    <div class="lookbook-grid">
      ${picks
        .map((other, idx) => {
          const total = parsePrice(hero.price) + parsePrice(other.price);
          return `
            <div class="lookbook-card" data-pick-idx="${idx}">
              <div class="lookbook-imgs">
                <img src="${escapeHtml(hero.img)}" alt="Hero">
                <img src="${escapeHtml(other.img)}" alt="Pairing">
              </div>
              <div style="font-size:12px;font-weight:700;color:var(--green);">$${total.toFixed(2)}</div>
              <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(other.brand || 'Item')} · ${escapeHtml(other.price || '')}</div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  openModal('Build Around Hero Piece', html);
  document.querySelectorAll('.lookbook-card').forEach((card) => {
    card.addEventListener('click', () => {
      const picked = picks[Number(card.dataset.pickIdx)];
      if (activeMode === 'separates') {
        if (rowKey === 'tops') {
          const idx = getFilteredBottoms().findIndex((i) => i.url === picked.url);
          if (idx !== -1) bottomIndex = idx;
        } else {
          const idx = getFilteredTops().findIndex((i) => i.url === picked.url);
          if (idx !== -1) topIndex = idx;
        }
      } else {
        if (rowKey === 'dresses') {
          const idx = getFilteredShoes().findIndex((i) => i.url === picked.url);
          if (idx !== -1) shoeIndex = idx;
        } else {
          const idx = getFilteredDresses().findIndex((i) => i.url === picked.url);
          if (idx !== -1) dressIndex = idx;
        }
      }
      renderAll();
      closeModal();
      showToast('Loaded lookbook combo!');
    });
  });
}

// 3. Mix-and-Match Matrix
function openMatrixModal() {
  const rowA = activeMode === 'separates' ? getFilteredTops().slice(0, 4) : getFilteredDresses().slice(0, 4);
  const rowB = activeMode === 'separates' ? getFilteredBottoms().slice(0, 4) : getFilteredShoes().slice(0, 4);

  if (rowA.length === 0 || rowB.length === 0) {
    showToast('Need items in both rows to build a matrix');
    return;
  }

  const labelA = activeMode === 'separates' ? 'Top' : 'Dress';
  const labelB = activeMode === 'separates' ? 'Bottom' : 'Shoes';

  const headerCells = rowB
    .map((b) => `<th><img class="matrix-thumb" src="${escapeHtml(b.img)}" alt="${labelB}"><div style="font-size:10px;">${escapeHtml(b.price || '')}</div></th>`)
    .join('');

  const bodyRows = rowA
    .map(
      (a, rIdx) => `
      <tr>
        <th><img class="matrix-thumb" src="${escapeHtml(a.img)}" alt="${labelA}"><div style="font-size:10px;">${escapeHtml(a.price || '')}</div></th>
        ${rowB
          .map((b, cIdx) => {
            const total = parsePrice(a.price) + parsePrice(b.price);
            return `
              <td class="matrix-cell" data-r="${rIdx}" data-c="${cIdx}">
                <div class="matrix-pair-imgs">
                  <img src="${escapeHtml(a.img)}" alt="${labelA}">
                  <img src="${escapeHtml(b.img)}" alt="${labelB}">
                </div>
                <div style="font-size:11px;font-weight:700;color:var(--green);margin-top:4px;">$${total.toFixed(2)}</div>
              </td>
            `;
          })
          .join('')}
      </tr>
    `
    )
    .join('');

  const html = `
    <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">
      Showing ${rowA.length * rowB.length} combinations from your first ${rowA.length} ${labelA.toLowerCase()}s × ${rowB.length} ${labelB.toLowerCase()}s. Click any cell to load.
    </div>
    <table class="matrix-table">
      <thead><tr><th>${labelA} \\ ${labelB}</th>${headerCells}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
  `;

  openModal('Mix-and-Match Matrix', html);
  document.querySelectorAll('.matrix-cell').forEach((cell) => {
    cell.addEventListener('click', () => {
      const r = Number(cell.dataset.r);
      const c = Number(cell.dataset.c);
      if (activeMode === 'separates') {
        topIndex = r;
        bottomIndex = c;
      } else {
        dressIndex = r;
        shoeIndex = c;
      }
      renderAll();
      closeModal();
      showToast('Loaded matrix outfit!');
    });
  });
}

// 4. This-or-That Showdown (A vs. B)
function openShowdownModal() {
  const visible = savedOutfits
    .map((combo, realIdx) => ({ combo, realIdx }))
    .filter(({ combo }) => activeBoard === 'All Outfits' || (combo.board || 'Favorites') === activeBoard);

  if (visible.length < 2) {
    showToast('Save at least 2 outfits in this board to compare');
    return;
  }

  let idxA = 0;
  let idxB = 1;

  const renderShowdown = () => {
    const a = visible[idxA];
    const b = visible[idxB];
    const piecesA = getComboItems(a.combo);
    const piecesB = getComboItems(b.combo);
    const totalA = piecesA.reduce((s, p) => s + parsePrice(p.price), 0);
    const totalB = piecesB.reduce((s, p) => s + parsePrice(p.price), 0);

    const html = `
      <div class="showdown-grid">
        <div class="showdown-card">
          <strong>Option A ($${totalA.toFixed(2)})</strong>
          <div class="showdown-imgs">${piecesA.map((p) => `<img src="${escapeHtml(p.img)}" alt="Item">`).join('')}</div>
          <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(piecesA.map((p) => p.brand || 'Item').join(' / '))}</div>
          <button type="button" class="pill-btn primary" id="keep-a-btn">Keep A (Remove B)</button>
        </div>
        <div class="showdown-card">
          <strong>Option B ($${totalB.toFixed(2)})</strong>
          <div class="showdown-imgs">${piecesB.map((p) => `<img src="${escapeHtml(p.img)}" alt="Item">`).join('')}</div>
          <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(piecesB.map((p) => p.brand || 'Item').join(' / '))}</div>
          <button type="button" class="pill-btn primary" id="keep-b-btn">Keep B (Remove A)</button>
        </div>
      </div>
      <div style="text-align:center;margin-top:12px;">
        <button type="button" class="mini-btn" id="next-pair-btn">Shuffle Pair</button>
      </div>
    `;
    openModal('This-or-That Showdown', html);

    document.getElementById('keep-a-btn').addEventListener('click', async () => {
      savedOutfits.splice(b.realIdx, 1);
      await chrome.storage.local.set({ savedOutfits });
      renderSavedOutfits();
      closeModal();
      showToast('Kept Option A!');
    });

    document.getElementById('keep-b-btn').addEventListener('click', async () => {
      savedOutfits.splice(a.realIdx, 1);
      await chrome.storage.local.set({ savedOutfits });
      renderSavedOutfits();
      closeModal();
      showToast('Kept Option B!');
    });

    document.getElementById('next-pair-btn').addEventListener('click', () => {
      if (visible.length >= 2) {
        idxA = Math.floor(Math.random() * visible.length);
        idxB = (idxA + 1 + Math.floor(Math.random() * (visible.length - 1))) % visible.length;
        renderShowdown();
      }
    });
  };

  renderShowdown();
}

// 5. Cost-Per-Wear / Budget Planner
function openBudgetModal() {
  const visible = savedOutfits.filter(
    (combo) => activeBoard === 'All Outfits' || (combo.board || 'Favorites') === activeBoard
  );

  if (visible.length === 0) {
    showToast('Save outfits first to plan a budget');
    return;
  }

  const html = `
    <div class="budget-summary">
      <span id="dedup-total">Deduplicated Total: $0.00 (0 unique pieces)</span>
      <label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px;">
        Est. Wears: <input type="number" id="est-wears-input" min="1" value="10" style="width:54px;padding:3px 6px;border-radius:6px;border:1px solid var(--border-strong);">
        <span id="cpw-output">$0.00 / wear</span>
      </label>
    </div>
    <div>
      ${visible
        .map((combo, idx) => {
          const pieces = getComboItems(combo);
          const sum = pieces.reduce((s, p) => s + parsePrice(p.price), 0);
          return `
            <label class="budget-row">
              <input type="checkbox" class="budget-check" data-idx="${idx}" checked>
              <div style="display:flex;gap:4px;">
                ${pieces.map((p) => `<img src="${escapeHtml(p.img)}" style="width:36px;height:36px;object-fit:contain;background:#fff;border-radius:4px;">`).join('')}
              </div>
              <div style="flex:1;font-size:12px;">${escapeHtml(pieces.map((p) => p.brand || 'Item').join(' + '))}</div>
              <strong style="font-size:12px;color:var(--green);">$${sum.toFixed(2)}</strong>
            </label>
          `;
        })
        .join('')}
    </div>
  `;

  openModal('Budget & Cost-Per-Wear Planner', html);

  const recalc = () => {
    const uniqueByUrl = new Map();
    document.querySelectorAll('.budget-check:checked').forEach((chk) => {
      const combo = visible[Number(chk.dataset.idx)];
      getComboItems(combo).forEach((p) => {
        if (p.url && !uniqueByUrl.has(p.url)) {
          uniqueByUrl.set(p.url, parsePrice(p.price));
        }
      });
    });

    let total = 0;
    uniqueByUrl.forEach((val) => { total += val; });
    const wears = Math.max(1, parseInt(document.getElementById('est-wears-input').value, 10) || 1);
    document.getElementById('dedup-total').textContent = `Deduplicated Total: $${total.toFixed(2)} (${uniqueByUrl.size} unique piece${uniqueByUrl.size === 1 ? '' : 's'})`;
    document.getElementById('cpw-output').textContent = `$${(total / wears).toFixed(2)} / wear`;
  };

  document.querySelectorAll('.budget-check').forEach((chk) => chk.addEventListener('change', recalc));
  document.getElementById('est-wears-input').addEventListener('input', recalc);
  recalc();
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
  const findCartBtn = () => {
    const buttons = Array.from(document.querySelectorAll('button, [role="button"]'));
    return buttons.find((b) => {
      const t = (b.innerText || '').toLowerCase();
      const l = (b.getAttribute('aria-label') || '').toLowerCase();
      return (
        !b.disabled &&
        (t.includes('add to cart') ||
          t.includes('add to bag') ||
          l.includes('add to cart') ||
          l.includes('add to bag'))
      );
    });
  };

  return new Promise((resolve) => {
    let attempts = 0;
    const maxAttempts = 12;
    const timer = setInterval(() => {
      attempts++;
      const btn = findCartBtn();
      if (btn) {
        clearInterval(timer);
        btn.click();
        resolve('added');
      } else if (attempts >= maxAttempts) {
        clearInterval(timer);
        resolve('not_found');
      }
    }, 500);
  });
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

function attachImageFallback(imgEl, item) {
  if (!imgEl || !item) return;

  let settled = false;
  const fallbackToAltOrSkip = () => {
    if (settled) return;
    if (item.img2 && !isPlaceholderUrl(item.img2) && imgEl.src !== item.img2 && !flippedUrls.has(item.url)) {
      flippedUrls.add(item.url);
      imgEl.src = item.img2;
      setTimeout(() => {
        if (!settled && (!imgEl.complete || imgEl.naturalWidth === 0 || isPlaceholderUrl(imgEl.currentSrc || imgEl.src))) {
          settled = true;
          brokenUrls.add(item.url);
          renderAll();
        }
      }, 4500);
    } else {
      settled = true;
      brokenUrls.add(item.url);
      renderAll();
    }
  };

  if (isPlaceholderUrl(imgEl.src)) {
    fallbackToAltOrSkip();
    return;
  }

  imgEl.addEventListener('load', () => {
    if (imgEl.naturalWidth > 0 && !isPlaceholderUrl(imgEl.currentSrc || imgEl.src)) {
      settled = true;
    } else {
      fallbackToAltOrSkip();
    }
  });

  imgEl.addEventListener('error', () => {
    fallbackToAltOrSkip();
  });

  setTimeout(() => {
    if (!settled && (!imgEl.complete || imgEl.naturalWidth === 0)) {
      fallbackToAltOrSkip();
    }
  }, 4500);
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
      const hasAlt = Boolean(item.img2 && !isPlaceholderUrl(item.img2));
      const primaryIsBad = isPlaceholderUrl(item.img);
      const isFlipped = hasAlt && (flippedUrls.has(item.url) || primaryIsBad);
      const displayImg = isFlipped ? item.img2 : item.img;

      const brandHtml = item.brand
        ? `<span class="info-pill" title="${escapeHtml(item.brand)}">${escapeHtml(item.brand)}</span>`
        : '';
      const sizeHtml = item.size
        ? `<span class="info-pill size-pill">Sz ${escapeHtml(item.size)}</span>`
        : '';
      const soldHtml = item.soldOut
        ? `<span class="info-pill sold-pill">Sold</span>`
        : '';
      const flipHtml =
        isActive && hasAlt && !primaryIsBad
          ? `<button type="button" class="flip-btn" data-flip="${escapeHtml(item.url)}" title="Toggle Front / Back view">${isFlipped ? 'Front' : 'Flip'}</button>`
          : '';
      const heroHtml = isActive
        ? `<button type="button" class="hero-btn" data-hero="${rowKey}" title="Build a 2x2 lookbook around this piece">Style This</button>`
        : '';

      return `
        <div class="card ${soldClass}" data-slot="${offset}" data-offset="${offset}" data-item-url="${escapeHtml(item.url)}">
          <div class="card-top-bar">
            <span>${label}</span>
            <div>
              <span class="counter">${itemIdx + 1}/${items.length}</span>
              ${isActive ? `<button class="remove-btn" data-remove="${rowKey}" title="Remove this item">✕</button>` : ''}
            </div>
          </div>
          <div class="img-wrap">
            <img src="${escapeHtml(displayImg)}" alt="${escapeHtml(item.title)}" style="transform: scale(${isActive ? scaleVal : 1});">
            ${heroHtml}
            ${flipHtml}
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

  el.querySelectorAll('.card[data-item-url]').forEach((card) => {
    const url = card.dataset.itemUrl;
    const item = items.find((i) => i.url === url);
    const imgEl = card.querySelector('.img-wrap img');
    if (imgEl && item) {
      attachImageFallback(imgEl, item);
    }
  });

  const removeBtn = el.querySelector('[data-remove]');
  if (removeBtn) {
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeCurrentItem(rowKey);
    });
  }

  const heroBtn = el.querySelector('[data-hero]');
  if (heroBtn) {
    heroBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openHeroLookbook(heroBtn.dataset.hero);
    });
  }

  const flipBtn = el.querySelector('[data-flip]');
  if (flipBtn) {
    flipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const url = flipBtn.dataset.flip;
      if (flippedUrls.has(url)) flippedUrls.delete(url);
      else flippedUrls.add(url);
      renderAll();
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
  populateSizeDropdown();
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
  updateUndoButton();
  updateHistoryButtons();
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
  const boardTotalEl = document.getElementById('board-total');
  if (!listEl) return;

  const visibleOutfits = savedOutfits
    .map((combo, realIdx) => ({ combo, realIdx }))
    .filter(({ combo }) => activeBoard === 'All Outfits' || (combo.board || 'Favorites') === activeBoard);

  if (countEl) countEl.textContent = visibleOutfits.length;

  const boardSum = visibleOutfits.reduce((sum, { combo }) => {
    const pieces = getComboItems(combo);
    return sum + pieces.reduce((s, p) => s + parsePrice(p.price), 0);
  }, 0);
  if (boardTotalEl) boardTotalEl.textContent = `$${boardSum.toFixed(2)}`;

  if (visibleOutfits.length === 0) {
    listEl.innerHTML = `<div class="empty-state" style="margin-top:20px;">No saved outfits in this board yet.<br>Click <strong>♥ Save Outfit</strong> (or press <strong>S</strong>).</div>`;
    return;
  }

  listEl.innerHTML = '';
  const assignableBoards = boards.filter((b) => b !== 'All Outfits');

  visibleOutfits.forEach(({ combo, realIdx }, visPos) => {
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
      <input type="text" class="saved-note-input" placeholder="Add outfit note..." value="${escapeHtml(combo.note || '')}" data-idx="${realIdx}">
      <div class="saved-footer">
        <span class="saved-price">$${total.toFixed(2)}${hasSold ? ' · SOLD' : ''}</span>
        <select class="saved-board-select" data-idx="${realIdx}">
          ${assignableBoards.map((b) => `<option value="${escapeHtml(b)}" ${b === currentBoard ? 'selected' : ''}>${escapeHtml(b)}</option>`).join('')}
        </select>
        <div class="saved-actions">
          <button class="order-btn" data-dir="up" data-idx="${realIdx}" title="Move up" ${visPos === 0 ? 'disabled' : ''}>▲</button>
          <button class="order-btn" data-dir="down" data-idx="${realIdx}" title="Move down" ${visPos === visibleOutfits.length - 1 ? 'disabled' : ''}>▼</button>
          <button class="delete-combo" data-idx="${realIdx}" title="Delete saved outfit">✕</button>
        </div>
      </div>
    `;

    card.addEventListener('click', (e) => {
      if (
        e.target.classList.contains('delete-combo') ||
        e.target.classList.contains('saved-board-select') ||
        e.target.classList.contains('saved-note-input') ||
        e.target.classList.contains('order-btn')
      ) return;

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

    card.querySelector('.saved-note-input').addEventListener('change', async (e) => {
      savedOutfits[realIdx].note = e.target.value;
      await chrome.storage.local.set({ savedOutfits });
    });

    card.querySelector('.saved-board-select').addEventListener('change', async (e) => {
      savedOutfits[realIdx].board = e.target.value;
      await chrome.storage.local.set({ savedOutfits });
      renderSavedOutfits();
    });

    card.querySelectorAll('.order-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const dir = btn.dataset.dir;
        const swapVisPos = dir === 'up' ? visPos - 1 : visPos + 1;
        if (swapVisPos < 0 || swapVisPos >= visibleOutfits.length) return;
        const targetRealIdx = visibleOutfits[swapVisPos].realIdx;
        const temp = savedOutfits[realIdx];
        savedOutfits[realIdx] = savedOutfits[targetRealIdx];
        savedOutfits[targetRealIdx] = temp;
        await chrome.storage.local.set({ savedOutfits });
        renderSavedOutfits();
      });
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
  if (shuffleHistory.length === 0) pushShuffleHistory();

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

  pushShuffleHistory();
  renderAll();
}

function toggleSlideshow() {
  const btn = document.getElementById('slideshow-btn');
  if (slideshowTimer) {
    clearInterval(slideshowTimer);
    slideshowTimer = null;
    if (btn) btn.textContent = '▶ Play';
    showToast('Slideshow paused');
  } else {
    slideshowTimer = setInterval(() => shuffle(), 2500);
    if (btn) btn.textContent = '⏸ Pause';
    showToast('Auto-shuffle playing (Space to pause)');
  }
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
      savedOutfits.unshift({ mode: 'separates', top, bottom, board: targetBoard, note: '' });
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
      savedOutfits.unshift({ mode: 'dresses', dress, shoe, accessory, board: targetBoard, note: '' });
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
  const map = {
    tops: {
      get: () => getFilteredTops()[topIndex],
      idx: () => tops.findIndex((i) => i.url === getFilteredTops()[topIndex]?.url),
      set: (u) => { tops = tops.filter((i) => i.url !== u); return chrome.storage.local.set({ tops }); }
    },
    bottoms: {
      get: () => getFilteredBottoms()[bottomIndex],
      idx: () => bottoms.findIndex((i) => i.url === getFilteredBottoms()[bottomIndex]?.url),
      set: (u) => { bottoms = bottoms.filter((i) => i.url !== u); return chrome.storage.local.set({ bottoms }); }
    },
    dresses: {
      get: () => getFilteredDresses()[dressIndex],
      idx: () => dresses.findIndex((i) => i.url === getFilteredDresses()[dressIndex]?.url),
      set: (u) => { dresses = dresses.filter((i) => i.url !== u); return chrome.storage.local.set({ dresses }); }
    },
    shoes: {
      get: () => getFilteredShoes()[shoeIndex],
      idx: () => shoes.findIndex((i) => i.url === getFilteredShoes()[shoeIndex]?.url),
      set: (u) => { shoes = shoes.filter((i) => i.url !== u); return chrome.storage.local.set({ shoes }); }
    },
    accessories: {
      get: () => getFilteredAccessories()[accIndex],
      idx: () => accessories.findIndex((i) => i.url === getFilteredAccessories()[accIndex]?.url),
      set: (u) => { accessories = accessories.filter((i) => i.url !== u); return chrome.storage.local.set({ accessories }); }
    }
  };

  const entry = map[rowKey];
  if (!entry) return;
  const item = entry.get();
  if (!item) return;

  undoStack.push({ rowKey, item, index: entry.idx() });
  if (undoStack.length > 25) undoStack.shift();

  await entry.set(item.url);

  if (!dismissedUrls.includes(item.url)) {
    dismissedUrls.push(item.url);
    await chrome.storage.local.set({ dismissedUrls });
  }

  renderAll();
  showToast('Item removed (Ctrl+Z to undo)');
}

async function undoLastRemove() {
  const last = undoStack.pop();
  if (!last) return;

  const listMap = { tops, bottoms, dresses, shoes, accessories };
  const arr = listMap[last.rowKey];
  if (!arr) return;

  if (!arr.some((i) => i.url === last.item.url)) {
    const insertAt = last.index >= 0 && last.index <= arr.length ? last.index : arr.length;
    arr.splice(insertAt, 0, last.item);
    await chrome.storage.local.set({ [last.rowKey]: arr });
  }

  dismissedUrls = dismissedUrls.filter((u) => u !== last.item.url);
  await chrome.storage.local.set({ dismissedUrls });

  renderAll();
  showToast(`Restored ${last.item.brand || 'item'}`);
}

async function clearAllSoldOut() {
  const before = tops.length + bottoms.length + dresses.length + shoes.length + accessories.length;
  tops = tops.filter((i) => !i.soldOut);
  bottoms = bottoms.filter((i) => !i.soldOut);
  dresses = dresses.filter((i) => !i.soldOut);
  shoes = shoes.filter((i) => !i.soldOut);
  accessories = accessories.filter((i) => !i.soldOut);
  const after = tops.length + bottoms.length + dresses.length + shoes.length + accessories.length;
  const removed = before - after;

  await chrome.storage.local.set({ tops, bottoms, dresses, shoes, accessories });
  renderAll();
  showToast(removed > 0 ? `Cleared ${removed} sold-out item(s)` : 'No sold-out items to clear');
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

async function sweepBoardStock() {
  const visibleOutfits = savedOutfits.filter(
    (combo) => activeBoard === 'All Outfits' || (combo.board || 'Favorites') === activeBoard
  );
  if (visibleOutfits.length === 0) {
    showToast('No saved outfits in this board');
    return;
  }

  const urlSet = new Set();
  visibleOutfits.forEach((combo) => {
    getComboItems(combo).forEach((p) => { if (p.url) urlSet.add(p.url); });
  });

  const urls = Array.from(urlSet);
  showToast(`Checking ${urls.length} saved item(s)...`);

  const soldMap = {};
  for (const url of urls) {
    soldMap[url] = (await runInBackgroundTab(url, checkIfSoldOutOnPage)) === true;
  }

  let flagged = 0;
  savedOutfits.forEach((combo) => {
    getComboItems(combo).forEach((p) => {
      if (soldMap[p.url]) {
        p.soldOut = true;
        flagged++;
      }
    });
  });

  await chrome.storage.local.set({ savedOutfits });
  renderSavedOutfits();
  showToast(flagged > 0 ? `Flagged ${flagged} sold-out piece(s) in board.` : 'All saved items look available!');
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
    showToast('Opened tabs so you can finish adding to cart.');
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

async function exportOutfitPng() {
  const pieces = getCurrentPieces();
  if (pieces.length === 0) {
    showToast('Select items first');
    return;
  }

  showToast('Rendering PNG collage...');
  const loadImage = (src) =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  const width = 900;
  const height = 1000;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f6f5f2';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#1c1c1c';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SpinStyle Outfit', width / 2, 62);

  const loaded = await Promise.all(pieces.map((p) => loadImage(p.item.img)));
  const total = pieces.reduce((sum, p) => sum + parsePrice(p.item.price), 0).toFixed(2);
  const cardTop = 95;
  const availHeight = 800;
  const slotHeight = availHeight / pieces.length;

  loaded.forEach((img, idx) => {
    const p = pieces[idx];
    const yCenter = cardTop + idx * slotHeight + slotHeight / 2 - 14;
    if (img) {
      const maxW = 540;
      const maxH = slotHeight - 66;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (width - dw) / 2, yCenter - dh / 2, dw, dh);
    }
    ctx.fillStyle = '#444';
    ctx.font = '600 18px system-ui, sans-serif';
    const meta = `${p.label}: ${p.item.brand || 'Item'}${p.item.size ? ` · Sz ${p.item.size}` : ''} · ${p.item.price || '—'}`;
    ctx.fillText(meta, width / 2, cardTop + (idx + 1) * slotHeight - 16);
  });

  ctx.fillStyle = '#0b6e4f';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`Combined Total: $${total}`, width / 2, 955);

  try {
    canvas.toBlob((blob) => {
      if (!blob) {
        showToast('PNG export blocked by image CORS — use Export HTML');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spinstyle-outfit-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Exported PNG collage!');
    }, 'image/png');
  } catch (_) {
    showToast('PNG export blocked by image CORS — use Export HTML');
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
  showToast('Exported HTML outfit card!');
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

// Modal listeners
document.getElementById('modal-close-btn').addEventListener('click', closeModal);
document.getElementById('studio-modal').addEventListener('click', (e) => {
  if (e.target.id === 'studio-modal') closeModal();
});

// Dark Mode Toggle
document.getElementById('dark-mode-btn').addEventListener('click', async () => {
  darkMode = !darkMode;
  applyDarkMode();
  await chrome.storage.local.set({ darkMode });
});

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

document.getElementById('studio-view-btn').addEventListener('click', openStudioView);
document.getElementById('matrix-btn').addEventListener('click', openMatrixModal);
document.getElementById('showdown-btn').addEventListener('click', openShowdownModal);
document.getElementById('budget-btn').addEventListener('click', openBudgetModal);
document.getElementById('hist-prev-btn').addEventListener('click', () => restoreHistorySnapshot(shuffleHistoryPos - 1));
document.getElementById('hist-next-btn').addEventListener('click', () => restoreHistorySnapshot(shuffleHistoryPos + 1));
document.getElementById('slideshow-btn').addEventListener('click', toggleSlideshow);

document.getElementById('undo-remove-btn').addEventListener('click', undoLastRemove);
document.getElementById('clear-sold-btn').addEventListener('click', clearAllSoldOut);
document.getElementById('shuffle-btn').addEventListener('click', shuffle);
document.getElementById('save-combo-btn').addEventListener('click', saveCurrentOutfit);
document.getElementById('check-sold-btn').addEventListener('click', checkCurrentStock);
document.getElementById('sweep-board-btn').addEventListener('click', sweepBoardStock);
document.getElementById('cart-btn').addEventListener('click', cartHelper);
document.getElementById('share-btn').addEventListener('click', shareCurrentOutfit);
document.getElementById('export-png-btn').addEventListener('click', exportOutfitPng);
document.getElementById('export-btn').addEventListener('click', exportOutfitCard);

// Color Harmony Toggle
document.getElementById('harmony-btn').addEventListener('click', (e) => {
  colorHarmonyOn = !colorHarmonyOn;
  e.target.classList.toggle('active', colorHarmonyOn);
  bottomIndex = 0; shoeIndex = 0; accIndex = 0;
  renderAll();
  showToast(colorHarmonyOn ? 'Color-Harmony matching ON' : 'Color-Harmony matching OFF');
});

// Lock Buttons
document.getElementById('lock-top-btn').addEventListener('click', (e) => {
  topLocked = !topLocked;
  e.target.classList.toggle('locked', topLocked);
  e.target.textContent = topLocked ? '🔒 Top Locked' : '🔓 Lock Top';
  if (colorHarmonyOn) renderAll();
});
document.getElementById('lock-bottom-btn').addEventListener('click', (e) => {
  bottomLocked = !bottomLocked;
  e.target.classList.toggle('locked', bottomLocked);
  e.target.textContent = bottomLocked ? '🔒 Bottom Locked' : '🔓 Lock Bottom';
  if (colorHarmonyOn) renderAll();
});
document.getElementById('lock-dress-btn').addEventListener('click', (e) => {
  dressLocked = !dressLocked;
  e.target.classList.toggle('locked', dressLocked);
  e.target.textContent = dressLocked ? '🔒 Dress Locked' : '🔓 Lock Dress';
  if (colorHarmonyOn) renderAll();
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

// Color Swatches & Filters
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

document.getElementById('brand-filter').addEventListener('input', (e) => {
  filters.brand = e.target.value || '';
  topIndex = 0; bottomIndex = 0; dressIndex = 0; shoeIndex = 0; accIndex = 0;
  renderAll();
});

document.getElementById('size-filter').addEventListener('change', (e) => {
  filters.size = e.target.value || 'all';
  topIndex = 0; bottomIndex = 0; dressIndex = 0; shoeIndex = 0; accIndex = 0;
  renderAll();
});

document.getElementById('sort-select').addEventListener('change', (e) => {
  filters.sort = e.target.value || 'newest';
  topIndex = 0; bottomIndex = 0; dressIndex = 0; shoeIndex = 0; accIndex = 0;
  renderAll();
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
  filters = { color: 'all', brand: '', size: 'all', sort: 'newest', maxPrimary: null, maxSecondary: null, maxTotal: null };
  colorHarmonyOn = false;
  document.getElementById('harmony-btn').classList.remove('active');
  setActiveColorSwatch('all');
  document.getElementById('brand-filter').value = '';
  document.getElementById('size-filter').value = 'all';
  document.getElementById('sort-select').value = 'newest';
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

  if (e.key === 'Escape') {
    closeModal();
    return;
  }

  if ((e.ctrlKey || e.metaKey) && k === 'z') {
    e.preventDefault();
    undoLastRemove();
    return;
  }

  if (e.key === '[') { restoreHistorySnapshot(shuffleHistoryPos - 1); return; }
  if (e.key === ']') { restoreHistorySnapshot(shuffleHistoryPos + 1); return; }
  if (e.code === 'Space') {
    e.preventDefault();
    toggleSlideshow();
    return;
  }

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
  ['tops', 'bottoms', 'dresses', 'shoes', 'accessories', 'savedOutfits', 'dismissedUrls', 'boards', 'sidebarCollapsed', 'darkMode'],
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
    darkMode = Boolean(data.darkMode);
    applyDarkMode();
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