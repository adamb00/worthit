import type { SavedItem, UserState } from './types';

const KEY = 'worthit:history';
const FREE_LIMIT = 20;

async function getPlan(): Promise<UserState['plan']> {
  const res = await chrome.storage.sync.get('worthit:user');
  const st = res?.['worthit:user'] as UserState | undefined;
  return st?.plan ?? 'free';
}

export async function listSaved(): Promise<SavedItem[]> {
  const res = await chrome.storage.local.get(KEY);
  const items = (res?.[KEY] as SavedItem[] | undefined) ?? [];
  // newest first
  return items.sort((a, b) => b.savedAt - a.savedAt);
}

export async function isSaved(asin: string): Promise<boolean> {
  const items = await listSaved();
  return items.some((x) => x.asin === asin);
}

export async function saveItem(
  item: SavedItem
): Promise<{ ok: true } | { ok: false; reason: 'limit' }> {
  const plan = await getPlan();
  const items = await listSaved();

  const existingIdx = items.findIndex((x) => x.asin === item.asin);
  if (existingIdx !== -1) {
    // update existing (move to top)
    const updated = { ...items[existingIdx], ...item, savedAt: Date.now() };
    const next = [updated, ...items.filter((_, i) => i !== existingIdx)];
    await chrome.storage.local.set({ [KEY]: next });
    return { ok: true };
  }

  if (plan === 'free' && items.length >= FREE_LIMIT) {
    return { ok: false, reason: 'limit' };
  }

  const next = [item, ...items];
  await chrome.storage.local.set({ [KEY]: next });
  return { ok: true };
}

export async function removeSaved(asin: string): Promise<void> {
  const items = await listSaved();
  const next = items.filter((x) => x.asin !== asin);
  await chrome.storage.local.set({ [KEY]: next });
}

export async function clearSaved(): Promise<void> {
  await chrome.storage.local.set({ [KEY]: [] });
}
