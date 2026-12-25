// Shared ThredUp scraping helper used by both popup.js and matcher.js

function extractThredUpItems() {
  const items = [];
  const seen = new Set();

  const getUrl = (img) =>
    img.currentSrc ||
    img.src ||
    img.getAttribute('data-src') ||
    (img.srcset ? img.srcset.split(',')[0].trim().split(' ')[0] : '');

  const COLOR_KEYWORDS = [
    'black', 'white', 'ivory', 'cream', 'beige', 'tan', 'khaki',
    'gray', 'grey', 'charcoal', 'silver',
    'brown', 'camel', 'chocolate',
    'red', 'burgundy', 'maroon', 'wine',
    'pink', 'blush', 'rose', 'magenta',
    'orange', 'coral', 'peach', 'rust',
    'yellow', 'mustard', 'gold',
    'green', 'olive', 'sage', 'emerald', 'mint', 'teal',
    'blue', 'navy', 'denim', 'chambray', 'cobalt', 'aqua',
    'purple', 'lavender', 'lilac', 'plum',
    'multi', 'floral', 'striped', 'plaid', 'print'
  ];

  const detectColor = (text) => {
    const lower = (text || '').toLowerCase();
    for (const c of COLOR_KEYWORDS) {
      if (new RegExp(`\\b${c}\\b`, 'i').test(lower)) {
        if (c === 'grey') return 'gray';
        if (c === 'ivory' || c === 'beige' || c === 'tan' || c === 'khaki') return 'cream';
        if (c === 'burgundy' || c === 'maroon' || c === 'wine') return 'red';
        if (c === 'blush' || c === 'rose' || c === 'magenta') return 'pink';
        if (c === 'coral' || c === 'peach' || c === 'rust') return 'orange';
        if (c === 'mustard' || c === 'gold') return 'yellow';
        if (c === 'olive' || c === 'sage' || c === 'emerald' || c === 'mint' || c === 'teal') return 'green';
        if (c === 'navy' || c === 'denim' || c === 'chambray' || c === 'cobalt' || c === 'aqua') return 'blue';
        if (c === 'lavender' || c === 'lilac' || c === 'plum') return 'purple';
        if (c === 'floral' || c === 'striped' || c === 'plaid' || c === 'print') return 'multi';
        if (c === 'charcoal' || c === 'silver') return 'gray';
        if (c === 'camel' || c === 'chocolate') return 'brown';
        return c;
      }
    }
    return '';
  };

  const extractSize = (card, rawText) => {
    // 1. Check explicit size data-testid / class attributes
    if (card) {
      const sizeEl = card.querySelector(
        '[data-testid*="size" i], [class*="size" i], [aria-label*="size" i]'
      );
      if (sizeEl) {
        const txt = (sizeEl.innerText || sizeEl.getAttribute('aria-label') || '').trim();
        const m = txt.match(/Size\s+([A-Za-z0-9.\s/-]{1,10})/i);
        if (m) return m[1].trim();
        if (txt && txt.length <= 10) return txt.replace(/^size\s*/i, '').trim();
      }
    }
    // 2. Fallback to text pattern "Size X"
    const sizeMatch = rawText.match(/\bSize\s+((?:XXS|XS|S|M|L|XL|XXL|2X|3X|4X|OS|One Size|\d{1,2}(?:\s*[PTL])?))\b/i);
    if (sizeMatch) return sizeMatch[1].toUpperCase();

    // 3. Fallback to standalone apparel size tokens in pipe/dot-separated text
    const tokenMatch = rawText.match(/(?:^|\s|•|\|)(XXS|XS|XXL|2X|3X|4X|XL|OS)(?:\s|$|•|\|)/i);
    if (tokenMatch) return tokenMatch[1].toUpperCase();

    return '';
  };

  const extractBrand = (card, imgAlt, rawText) => {
    // 1. Check explicit brand DOM element
    if (card) {
      const brandEl = card.querySelector(
        '[data-testid*="brand" i], [class*="brand" i], h2, h3, strong'
      );
      if (brandEl) {
        const txt = (brandEl.innerText || '').trim();
        if (txt && txt.length >= 2 && txt.length <= 40 && !/^\$/.test(txt) && !/^size\b/i.test(txt)) {
          return txt;
        }
      }
    }

    // 2. Fallback: first line of card text before price/size
    if (card && card.innerText) {
      const lines = card.innerText
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length >= 2 && !/^\$/.test(l) && !/^size\b/i.test(l) && !/^\d+%?\s*off/i.test(l) && !/^est\.\s*retail/i.test(l) && !/^new with tags/i.test(l));
      if (lines.length > 0 && lines[0].length <= 40) {
        return lines[0];
      }
    }

    // 3. Fallback: parse from image alt (often "Brand Name Item Type")
    if (imgAlt && imgAlt.length > 2) {
      const cleaned = imgAlt.replace(/^front\s+view\s+of\s+/i, '').trim();
      const parts = cleaned.split(/\s+/);
      if (parts.length >= 2) return parts.slice(0, 2).join(' ');
    }

    // 4. Last resort: before price in rawText
    const beforePrice = rawText.split('$')[0].trim();
    if (beforePrice && beforePrice.length <= 36) return beforePrice;

    return '';
  };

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
      const src = getUrl(img);
      return src && !src.startsWith('data:');
    });

    if (imgCandidates.length === 0) return;

    // Pick the best front-view photo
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
    const imgAlt = (chosenImg.alt || '').trim();
    const priceMatch = rawText.match(/\$\d+(?:\.\d{2})?/);

    const brand = extractBrand(card, imgAlt, rawText);
    const size = extractSize(card, rawText);
    const color = detectColor(`${imgAlt} ${rawText} ${href}`);

    seen.add(href);
    items.push({
      url: href,
      img: getUrl(chosenImg),
      title: imgAlt || 'ThredUp Item',
      price: priceMatch ? priceMatch[0] : '',
      brand: brand || '',
      size: size || '',
      color: color || ''
    });
  });

  return items;
}

// Used by matcher.js live polling (returns both detected category and items)
function scrapeThredUpWithCategory() {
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

  return { category, items: extractThredUpItems() };
}