import type { WorthItStats } from './types';

const KEY = 'worthit:stats';

export async function getStats(): Promise<WorthItStats> {
  const res = await chrome.storage.local.get(KEY);
  const s = res?.[KEY] as WorthItStats | undefined;

  const hasAllRequired =
    s?.installedAt &&
    s.inlineShown != null &&
    s.popupShown != null &&
    s.saveClicks != null &&
    s.historyOpened != null;

  if (hasAllRequired) return s;

  const now = Date.now();
  const init: WorthItStats = {
    installedAt: s?.installedAt ?? now,
    inlineShown: s?.inlineShown ?? 0,
    popupShown: s?.popupShown ?? 0,
    saveClicks: s?.saveClicks ?? 0,
    historyOpened: s?.historyOpened ?? 0,
  };

  if (s?.lastInlineAt) init.lastInlineAt = s.lastInlineAt;
  if (s?.lastPopupAt) init.lastPopupAt = s.lastPopupAt;
  if (s?.lastSaveAt) init.lastSaveAt = s.lastSaveAt;
  if (s?.lastHistoryAt) init.lastHistoryAt = s.lastHistoryAt;

  await chrome.storage.local.set({ [KEY]: init });
  return init;
}

export async function bumpStat(
  name: 'inlineShown' | 'popupShown' | 'saveClicks' | 'historyOpened'
) {
  const s = await getStats();

  const next: WorthItStats = {
    ...s,
    [name]: (s[name] ?? 0) + 1,
  };

  const now = Date.now();
  if (name === 'inlineShown') next.lastInlineAt = now;
  if (name === 'popupShown') next.lastPopupAt = now;
  if (name === 'saveClicks') next.lastSaveAt = now;
  if (name === 'historyOpened') next.lastHistoryAt = now;

  await chrome.storage.local.set({ [KEY]: next });
}

export async function resetStats() {
  const init: WorthItStats = {
    installedAt: Date.now(),
    inlineShown: 0,
    popupShown: 0,
    saveClicks: 0,
    historyOpened: 0,
  };
  await chrome.storage.local.set({ [KEY]: init });
  return init;
}
