// Shared ThredUp scraping helper used by both popup.js and matcher.js

function extractThredUpItems() {
  const items = [];
  const seen = new Set();

  const getUrl = (img) =>
    img.currentSrc ||
    img.src ||
    img.getAttribute('data-src') ||
    (img.srcset ? img.srcset.split(',')[0].trim().split(' ')[0] : '');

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