export type Plan = 'free' | 'pro';

export type UserState = {
  plan: Plan;
  // később: authToken, quota, customerId, stb.
};

export type UiStatus =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ok'; message: string }
  | { kind: 'error'; message: string };

export type ProductContext = {
  url: string;
  asin: string | null;
  title: string | null;
  price: number | null;
  currency: string | null;
  reviewCount: number | null;
  bsr: number | null;
  bsrCategory: string | null;

  detailsAsin?: string | null;
  urlAsin?: string | null;
};

export type VerdictLevel = 'green' | 'yellow' | 'red';

export type Verdict = {
  level: VerdictLevel;
  title: string;
  score: number;
  reasons: string[];
};

export type SavedItem = {
  asin: string;
  title: string | null;
  url: string;
  price: number | null;
  currency: string | null;
  reviewCount: number | null;
  bsr: number | null;
  bsrCategory: string | null;

  verdictLevel: VerdictLevel;
  verdictScore: number;

  savedAt: number;
};

export type WorthItStats = {
  installedAt: number;
  inlineShown: number;
  popupShown: number;
  saveClicks: number;
  historyOpened: number;
  lastInlineAt?: number;
  lastPopupAt?: number;
  lastSaveAt?: number;
  lastHistoryAt?: number;
};
