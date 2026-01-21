import type { ProductContext } from '../shared/types';
import { computeVerdict } from '../shared/verdict';
import { renderInlinePanel } from './inlinePanel';
import { bumpStat } from '../shared/stats';
function getText(el: Element | null): string {
  return (el?.textContent ?? '').trim();
}

function parseNumberLoose(input: string): number | null {
  // 1) kiszedjük a pénznemeket, betűket, maradjon szám + szeparátor
  const cleaned = input.replace(/[^\d.,\s]/g, '').trim();

  if (!cleaned) return null;

  // 2) vegyük ki a szóközöket (ezres elválasztó lehet)
  const s = cleaned.replace(/\s/g, '');

  // 3) Ha van mindkettő (.,) akkor az utolsó előfordulás lesz a tizedes jel
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');

  const hasComma = lastComma !== -1;
  const hasDot = lastDot !== -1;

  let normalized = s;

  if (hasComma && hasDot) {
    const decPos = Math.max(lastComma, lastDot);
    const intPart = s.slice(0, decPos).replace(/[.,]/g, '');
    const decPart = s
      .slice(decPos + 1)
      .replace(/[.,]/g, '')
      .slice(0, 2);
    normalized = intPart + '.' + decPart;
  } else if (hasComma || hasDot) {
    const pos = hasComma ? lastComma : lastDot;
    const after = s.slice(pos + 1);

    // ha 2 számjegy van utána, akkor tizedesnek vesszük, különben ezres
    if (after.length === 2) {
      const intPart = s.slice(0, pos).replace(/[.,]/g, '');
      const decPart = after.replace(/[.,]/g, '');
      normalized = intPart + '.' + decPart;
    } else {
      normalized = s.replace(/[.,]/g, '');
    }
  } else {
    normalized = s;
  }

  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function extractASIN(): string | null {
  // 0) Product details / detail bullets ASIN mező (gyakran a "valódi" variáció ASIN)
  const detailTextCandidates: string[] = [];

  const detailsBlocks = [
    document.querySelector('#detailBullets_feature_div'),
    document.querySelector('#detailBulletsWrapper_feature_div'),
    document.querySelector('#prodDetails'),
    document.querySelector('#productDetails_detailBullets_sections1'),
    document.querySelector('#productDetails_db_sections'),
  ].filter(Boolean) as Element[];

  for (const el of detailsBlocks) {
    const t = (el as HTMLElement).innerText || el.textContent || '';
    if (t) detailTextCandidates.push(t);
  }

  const detailsText = detailTextCandidates.join('\n');

  // "ASIN : B0XXXX" vagy "ASIN ‏ : ‎ B0XXXX"
  const mDetails = detailsText.match(
    /\bASIN\b[\s\u200e\u200f\u202a-\u202e]*[:：]?\s*([A-Z0-9]{10})\b/
  );
  if (mDetails) return mDetails[1];

  // 1) hidden input (néha pontos)
  const asinInput =
    document.querySelector<HTMLInputElement>('input#ASIN') ||
    document.querySelector<HTMLInputElement>('input[name="ASIN"]');
  if (asinInput?.value?.trim()) return asinInput.value.trim();

  // 2) URL /dp/ASIN
  const m1 = location.pathname.match(/\/dp\/([A-Z0-9]{10})/);
  if (m1) return m1[1];

  // 3) /gp/product/ASIN
  const m2 = location.pathname.match(/\/gp\/product\/([A-Z0-9]{10})/);
  if (m2) return m2[1];

  // 4) canonical link
  const canon = document.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  const href = canon?.href ?? '';
  const m3 = href.match(/\/dp\/([A-Z0-9]{10})/);
  if (m3) return m3[1];

  return null;
}

function extractTitle(): string | null {
  const t =
    getText(document.querySelector('#productTitle')) ||
    getText(document.querySelector('h1'));
  return t || null;
}

function extractPrice(): {
  price: number | null;
  currency: string | null;
  raw: string | null;
} {
  const raw =
    getText(document.querySelector('.a-price .a-offscreen')) ||
    getText(document.querySelector('#priceblock_ourprice')) ||
    getText(document.querySelector('#priceblock_dealprice')) ||
    getText(document.querySelector('#priceblock_saleprice'));

  if (!raw) return { price: null, currency: null, raw: null };

  const currencySymbolMatch = raw.match(/[€$£¥]/);
  const currencyCodeMatch = raw.match(/(^|[^A-Z])([A-Z]{3})(?=\d|[.,\s])/);
  const currency = currencySymbolMatch
    ? currencySymbolMatch[0]
    : currencyCodeMatch
    ? currencyCodeMatch[2]
    : null;
  const num = parseNumberLoose(raw);
  return { price: num, currency, raw };
}

function extractReviewCount(): number | null {
  const raw =
    getText(document.querySelector('#acrCustomerReviewText')) ||
    getText(document.querySelector('a[data-hook="see-all-reviews-link-foot"]'));

  if (!raw) return null;
  // pl. "1,234 ratings"
  const n = parseNumberLoose(raw);
  return n;
}

function extractBSR(): {
  bsr: number | null;
  category: string | null;
  sample: string | null;
} {
  const candidates: Element[] = [];

  const ids = [
    '#detailBullets_feature_div',
    '#detailBulletsWrapper_feature_div',
    '#productDetails_detailBullets_sections1',
    '#productDetails_db_sections',
    '#prodDetails',
  ];

  for (const sel of ids) {
    const el = document.querySelector(sel);
    if (el) candidates.push(el);
  }

  // 1) Prefer innerText (kevesebb JS zaj)
  const preferredText = candidates
    .map((el) => (el as HTMLElement).innerText || el.textContent || '')
    .join('\n')
    .trim();

  // 2) Fallback: teljes oldal innerText (de csak ha muszáj)
  const fallbackText = (
    (document.body as HTMLElement | null)?.innerText ?? ''
  ).trim();

  const text = preferredText.length > 50 ? preferredText : fallbackText;

  const bsrSectionMatch = text.match(/Best Sellers Rank[\s\S]{0,500}/i);
  const searchText = bsrSectionMatch ? bsrSectionMatch[0] : text;

  // Debug minta: a BSR környékét próbáljuk meg visszaadni, ne az elejét.
  // Ha találunk "#... in ..." mintát, akkor a környezetét adjuk.
  // # opcionális, mert sok oldalon nincs kitéve
  const re = /(?:#\s*)?([0-9][0-9.,\s]*)\s*in\s*([^\n\r#]+)/i;
  const m = searchText.match(re);

  const makeSample = (haystack: string, idx: number) => {
    const start = Math.max(0, idx - 250);
    const end = Math.min(haystack.length, idx + 550);
    return haystack.slice(start, end);
  };

  if (m && typeof m.index === 'number') {
    const rank = parseNumberLoose(m[1] ?? '');
    const cat = (m[2] ?? '')
      .replace(/\(.*?\)/g, '')
      .replace(/See Top.*$/i, '')
      .trim();
    return {
      bsr: rank,
      category: cat || null,
      sample: makeSample(searchText, m.index),
    };
  }

  // Néha nincs "in", hanem nyelvi változat (ritkább). Próbáljunk csak ranket fogni:
  const re2 = /Best Sellers Rank[\s\S]*?(?:#\s*)?([0-9][0-9.,\s]*)/i;
  const m2 = text.match(re2);
  if (m2 && typeof m2.index === 'number') {
    const rank = parseNumberLoose(m2[1] ?? '');
    return { bsr: rank, category: null, sample: makeSample(text, m2.index) };
  }

  // Ha semmi, adjunk vissza egy értelmesebb mintát a preferredText elejéből
  const sample = (preferredText || fallbackText).slice(0, 800);
  return { bsr: null, category: null, sample };
}

function extractContext(): ProductContext {
  const asin = extractASIN();
  const title = extractTitle();
  const { price, currency } = extractPrice();
  const reviewCount = extractReviewCount();
  const { bsr, category } = extractBSR();

  return {
    url: location.href,
    asin,
    title,
    price,
    currency,
    reviewCount,
    bsr,
    bsrCategory: category,
  };
}

// Popup → content script kérés
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'WORTHIT_GET_CONTEXT') {
    const ctx = extractContext();
    sendResponse({ ok: true, data: ctx });
    return true; // async kompatibilitás (biztos ami biztos)
  }
});

// Amazon SPA: figyeljük az URL változást
function watchUrlChanges(onChange: () => void) {
  let lastUrl = location.href;
  let scheduled = false;

  const obs = new MutationObserver(() => {
    if (location.href !== lastUrl && !scheduled) {
      lastUrl = location.href;
      scheduled = true;

      setTimeout(() => {
        scheduled = false;
        onChange();
      }, 300);
    }
  });

  obs.observe(document.documentElement, { subtree: true, childList: true });
  return () => obs.disconnect();
}

let mountTimer: number | null = null;

async function tryMountInlinePanelWithRetry() {
  if (mountTimer) {
    clearTimeout(mountTimer);
    mountTimer = null;
  }

  const startedAt = Date.now();
  const TIMEOUT = 6000; // max 6s-ig próbálkozunk

  async function attempt() {
    const ctx = extractContext();

    // csak akkor mountolunk, ha ez TÉNYLEG termékoldal
    if (ctx.asin && (ctx.bsr || ctx.reviewCount || ctx.price)) {
      const verdict = computeVerdict(ctx);
      await bumpStat('inlineShown');
      await renderInlinePanel(ctx, verdict);
      return;
    }

    if (Date.now() - startedAt < TIMEOUT) {
      mountTimer = window.setTimeout(attempt, 400);
    }
  }

  attempt();
}

tryMountInlinePanelWithRetry();

watchUrlChanges(() => {
  tryMountInlinePanelWithRetry();
});

// inline panel “Frissítés” gombja üzen ezen keresztül
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'WORTHIT_INLINE_REFRESH') {
    tryMountInlinePanelWithRetry().then(() => sendResponse({ ok: true }));
    return true;
  }
});
