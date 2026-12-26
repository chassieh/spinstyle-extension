// Shared ThredUp scraping helper used by both popup.js and matcher.js

function classifyGarment(text, url) {
  const combined = `${text || ''} ${decodeURIComponent(url || '')}`.toLowerCase();

  // Exclude outerwear, swim, intimates, sleepwear, etc.
  const excludePattern =
    /\b(swimsuit|swimsuits|bikini|bikinis|coat|coats|jacket|jackets|blazer|blazers|vest|vests|outerwear|sock|socks|tight|tights|pajama|pajamas|robe|robes|bra|bras|underwear|kimono|kimonos)\b/;
  if (excludePattern.test(combined)) return null;

  // Shoes (check before dresses/bottoms so "dress shoe" or "bootcut" is handled cleanly)
  const shoesPattern =
    /\b(shoe|shoes|boot|boots|bootie|booties|heel|heels|sandal|sandals|sneaker|sneakers|flat|flats|loafer|loafers|mule|mules|clog|clogs|pump|pumps|wedge|wedges|flip\s*flop|flip\s*flops|footwear|espadrille|espadrilles|oxford|oxfords|moccasin|moccasins|slipper|slippers)\b/;
  if (shoesPattern.test(combined)) return 'shoes';

  // Bags, scarves & accessories
  const accessoriesPattern =
    /\b(bag|bags|handbag|handbags|purse|purses|tote|totes|clutch|clutches|backpack|backpacks|wallet|wallets|crossbody|satchel|satchels|wristlet|wristlets|hobo|fanny\s*pack|accessory|accessories|scarf|scarves|belt|belts|hat|hats|beanie|beanies|cap|caps|sunglass|sunglasses|jewelry|necklace|necklaces|earring|earrings|bracelet|bracelets|ring|rings|watch|watches|gloves|shawl|wrap)\b/;
  if (accessoriesPattern.test(combined)) return 'accessories';

  // Dresses, gowns, jumpsuits & rompers
  const dressesPattern =
    /\b(dress|dresses|gown|gowns|jumpsuit|jumpsuits|romper|rompers|sundress|sundresses|maxi|midi|mini\s+dress|cocktail\s+dress|casual\s+dress|sweater\s+dress|shirt\s+dress|wrap\s+dress)\b/;
  if (dressesPattern.test(combined)) return 'dresses';

  // Bottoms (before tops so "cropped pant" or "high-rise jean" never gets misclassified)
  const bottomsPattern =
    /\b(skirt|skirts|pant|pants|jean|jeans|denim|short|shorts|trouser|trousers|legging|leggings|bottom|bottoms|culotte|culottes|jogger|joggers|skort|skorts|capri|capris|chino|chinos|slack|slacks|cargo|khaki|khakis|palazzo|flare|bootcut|straight leg|wide leg|jegging|jeggings)\b/;
  if (bottomsPattern.test(combined)) return 'bottoms';

  // Tops
  const topsPattern =
    /\b(top|tops|shirt|shirts|blouse|blouses|sweater|sweaters|tee|tees|t-shirt|t-shirts|tshirt|tshirts|camisole|cami|cardigan|cardigans|hoodie|hoodies|pullover|pullovers|tunic|tunics|tank|tanks|henley|polo|flannel|button-down|button down|button-up|button up|crewneck|turtleneck|v-neck|vneck|sweatshirt|sweatshirts|crop top|bodysuit|jersey|knit|raglan|peasant|peplum|wrap top|halter|tube top)\b/;
  if (topsPattern.test(combined)) return 'tops';

  return null;
}

function isPlaceholderImage(src, alt = '') {
  if (!src) return true;
  const s = src.toLowerCase();
  const a = (alt || '').toLowerCase();
  return (
    s.startsWith('data:') ||
    s.endsWith('.svg') ||
    s.endsWith('.gif') ||
    /(spinner|loading|loader|placeholder|blank|pixel|spacer|lazy)/i.test(s) ||
    /(spinner|loading|placeholder)/i.test(a)
  );
}

function extractThredUpItems() {
  const items = [];
  const seen = new Set();

  const getUrl = (img) =>
    img.getAttribute('data-src') ||
    img.currentSrc ||
    img.src ||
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

  const isJunkBrandLine = (txt) => {
    if (!txt) return true;
    const t = txt.trim();
    return (
      t.length < 2 ||
      t.length > 40 ||
      /^\$/.test(t) ||
      /^size\b/i.test(t) ||
      /^\d+%?\s*off/i.test(t) ||
      /^est\.\s*retail/i.test(t) ||
      /^new with tags/i.test(t) ||
      /^image\s+\d+\s+of\s+\d+$/i.test(t) ||
      /^\d+\s*\/\s*\d+$/.test(t) ||
      /^(favorite|save|quick view|similar|more colors)$/i.test(t)
    );
  };

  const extractSize = (card, rawText) => {
    if (card) {
      const sizeEl = card.querySelector(
        '[data-testid*="size" i], [class*="size" i], [aria-label*="size" i]'
      );
      if (sizeEl) {
        const txt = (sizeEl.innerText || sizeEl.getAttribute('aria-label') || '').trim();
        const m = txt.match(/Size\s+([A-Za-z0-9.\s/-]{1,12})/i);
        if (m) return m[1].trim();
        if (txt && txt.length <= 12) return txt.replace(/^size\s*/i, '').trim();
      }
    }
    const sizeMatch = rawText.match(
      /\bSize\s+((?:XXS|XS|S|M|L|XL|XXL|2X|3X|4X|5XL|OS|One Size|\d{1,2}(?:\.\d)?(?:\s*[PTLW])?))\b/i
    );
    if (sizeMatch) return sizeMatch[1].toUpperCase();

    const tokenMatch = rawText.match(
      /(?:^|\s|•|\|)(XXS|XS|XXL|2X|3X|4X|5XL|XL|OS)(?:\s|$|•|\|)/i
    );
    if (tokenMatch) return tokenMatch[1].toUpperCase();

    return '';
  };

  const extractBrand = (card, imgAlt, rawText) => {
    if (card) {
      const brandEl = card.querySelector(
        '[data-testid*="brand" i], [class*="brand" i], h2, h3, strong'
      );
      if (brandEl) {
        const txt = (brandEl.innerText || '').trim();
        if (!isJunkBrandLine(txt)) {
          return txt;
        }
      }
    }

    if (card && card.innerText) {
      const lines = card.innerText
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => !isJunkBrandLine(l));
      if (lines.length > 0) {
        return lines[0];
      }
    }

    if (imgAlt && imgAlt.length > 2) {
      const cleaned = imgAlt
        .replace(/^front\s+view\s+of\s+/i, '')
        .replace(/^image\s+\d+\s+of\s+\d+\s*/i, '')
        .trim();
      const parts = cleaned.split(/\s+/);
      if (parts.length >= 2) {
        const candidate = parts.slice(0, 2).join(' ');
        if (!isJunkBrandLine(candidate)) return candidate;
      }
    }

    const beforePrice = rawText
      .split('$')[0]
      .replace(/image\s+\d+\s+of\s+\d+/gi, '')
      .trim();
    if (!isJunkBrandLine(beforePrice) && beforePrice.length <= 36) return beforePrice;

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
      return !isPlaceholderImage(src, img.alt || '');
    });

    if (imgCandidates.length === 0) return;

    // Pick the best front-view photo
    let chosenImg =
      imgCandidates.find(
        (img) => /front/i.test(img.alt || '') || /front/i.test(getUrl(img))
      ) ||
      imgCandidates.find(
        (img) => !/back/i.test(img.alt || '') && !/back/i.test(getUrl(img))
      );

    if (!chosenImg) {
      chosenImg = imgCandidates[0];
    } else if (imgCandidates.length > 1 && chosenImg === imgCandidates[0]) {
      const firstUrl = getUrl(imgCandidates[0]);
      const secondUrl = getUrl(imgCandidates[1]);
      if (!/front/i.test(firstUrl) && !/back/i.test(secondUrl)) {
        chosenImg = imgCandidates[1];
      }
    }

    const primaryUrl = getUrl(chosenImg);
    const altImgObj = imgCandidates.find((img) => {
      const u = getUrl(img);
      return u && u !== primaryUrl;
    });
    const altUrl = altImgObj ? getUrl(altImgObj) : '';

    const rawText = (card ? card.innerText : '').replace(/\s+/g, ' ').trim();
    const imgAlt = (chosenImg.alt || '').trim();
    const priceMatch = rawText.match(/\$\d+(?:\.\d{2})?/);

    const detectedCategory = classifyGarment(`${imgAlt} ${rawText}`, href);
    if (!detectedCategory) return;

    const brand = extractBrand(card, imgAlt, rawText);
    const size = extractSize(card, rawText);
    const color = detectColor(`${imgAlt} ${rawText} ${href}`);

    seen.add(href);
    items.push({
      url: href,
      img: primaryUrl,
      img2: altUrl,
      title: imgAlt || 'ThredUp Item',
      price: priceMatch ? priceMatch[0] : '',
      brand: brand || '',
      size: size || '',
      color: color || '',
      detectedCategory
    });
  });

  return items;
}

// Used by matcher.js live polling:
// 1. If the page itself is clearly a single category, assign all items to that row.
// 2. If it's a broad/mixed page, sort each item by its own detectedCategory!
function scrapeThredUpWithCategory() {
  const url = decodeURIComponent(window.location.href).toLowerCase();
  const h1 = (document.querySelector('h1')?.innerText || '').toLowerCase();
  const combined = `${url} ${h1}`;

  let pageCategory = null;
  if (/(\/dresses\b|category_tags=dresses|women's dresses|women’s dresses)/.test(combined)) {
    pageCategory = 'dresses';
  } else if (/(\/shoes\b|category_tags=shoes|women's shoes|women’s shoes)/.test(combined)) {
    pageCategory = 'shoes';
  } else if (/(\/handbags\b|\/accessories\b|category_tags=handbags|category_tags=accessories|scarves)/.test(combined)) {
    pageCategory = 'accessories';
  } else if (/(skirt|pant|jean|short|trouser|legging|bottom|culotte|jogger)/.test(combined) && !/excluded=/.test(url)) {
    pageCategory = 'bottoms';
  } else if (/(top|shirt|blouse|sweater|tee|camisole|cardigan|hoodie|pullover|tunic|tank)/.test(combined) && !/excluded=/.test(url)) {
    pageCategory = 'tops';
  }

  const allItems = extractThredUpItems();
  if (allItems.length === 0) return null;

  if (pageCategory) {
    return {
      mode: 'single',
      category: pageCategory,
      tops: pageCategory === 'tops' ? allItems : [],
      bottoms: pageCategory === 'bottoms' ? allItems : [],
      dresses: pageCategory === 'dresses' ? allItems : [],
      shoes: pageCategory === 'shoes' ? allItems : [],
      accessories: pageCategory === 'accessories' ? allItems : []
    };
  }

  const tops = allItems.filter((item) => item.detectedCategory === 'tops');
  const bottoms = allItems.filter((item) => item.detectedCategory === 'bottoms');
  const dresses = allItems.filter((item) => item.detectedCategory === 'dresses');
  const shoes = allItems.filter((item) => item.detectedCategory === 'shoes');
  const accessories = allItems.filter((item) => item.detectedCategory === 'accessories');

  if (!tops.length && !bottoms.length && !dresses.length && !shoes.length && !accessories.length) {
    return null;
  }

  return {
    mode: 'mixed',
    category: 'mixed',
    tops,
    bottoms,
    dresses,
    shoes,
    accessories
  };
}