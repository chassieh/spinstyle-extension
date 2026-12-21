// Automatically syncs visible ThredUp items on scroll, pagination (Page 2+), and DOM updates
(function () {
  // Small floating badge on ThredUp so you can see live sync activity
  const badge = document.createElement('div');
  badge.style.cssText = `
    position: fixed;
    bottom: 14px;
    left: 14px;
    z-index: 999999;
    background: rgba(28, 28, 28, 0.88);
    color: #fff;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 11px;
    padding: 6px 10px;
    border-radius: 999px;
    pointer-events: none;
    box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  `;
  badge.textContent = 'Matcher Sync: waiting...';
  document.body.appendChild(badge);

  function setBadge(text, color = '#fff') {
    badge.textContent = `Matcher Sync: ${text}`;
    badge.style.color = color;
  }

  function detectCategory() {
    const url = decodeURIComponent(window.location.href).toLowerCase();
    const h1 = (document.querySelector('h1')?.innerText || '').toLowerCase();
    const combined = `${url} ${h1}`;

    if (/(skirt|pant|jean|short|trouser|legging|bottom|culotte|jogger)/.test(combined)) {
      return 'bottoms';
    }
    if (/(top|shirt|blouse|sweater|tee|camisole|cardigan|hoodie|pullover|tunic|tank)/.test(combined)) {
      return 'tops';
    }
    return null;
  }

  function scrapeVisibleItems() {
    const items = [];
    const seen = new Set();
    const allLinks = document.querySelectorAll('a[href]');

    allLinks.forEach((link) => {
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

    return items;
  }

  let syncTimer = null;
  let lastUrl = window.location.href;
  let isSyncing = false;

  async function runSync() {
    if (isSyncing) return;
    isSyncing = true;

    try {
      const category = detectCategory();
      if (!category) {
        setBadge('category not detected', '#f5c26b');
        return;
      }

      const scraped = scrapeVisibleItems();
      if (scraped.length === 0) {
        setBadge(`${category} (loading...)`, '#ccc');
        return;
      }

      const data = await chrome.storage.local.get([category]);
      const existing = data[category] || [];
      const existingUrls = new Set(existing.map((i) => i.url));

      const newItems = scraped.filter((item) => !existingUrls.has(item.url));
      if (newItems.length > 0) {
        const merged = [...existing, ...newItems];
        await chrome.storage.local.set({ [category]: merged });
        setBadge(`${category}: ${merged.length} saved (+${newItems.length})`, '#6ee7b7');
      } else {
        setBadge(`${category}: ${existing.length} saved (up to date)`, '#d1d5db');
      }
    } finally {
      isSyncing = false;
    }
  }

  function scheduleSync(delay = 400) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(runSync, delay);
  }

  // Watch for DOM changes so Page 2+ cards are caught as soon as they finish rendering
  const observer = new MutationObserver(() => {
    scheduleSync(600);
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // Also trigger on scroll and URL changes (SPA pagination)
  window.addEventListener('scroll', () => scheduleSync(400), { passive: true });
  setInterval(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      scheduleSync(800);
      // Do a second check shortly after in case Page 2 renders slowly
      setTimeout(runSync, 2000);
    }
  }, 500);

  scheduleSync(500);
})();