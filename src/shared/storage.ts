import type { UserState } from './types';
import { chromeApi } from './chrome';

const KEY = 'worthit:user';
const defaultState: UserState = { plan: 'free' };

export async function getUserState(): Promise<UserState> {
  if (!chromeApi?.storage?.sync) return defaultState;

  const res = await chromeApi.storage.sync.get(KEY);
  return (res?.[KEY] as UserState) ?? defaultState;
}

export async function setUserState(state: UserState): Promise<void> {
  if (!chromeApi?.storage?.sync) return;
  await chromeApi.storage.sync.set({ [KEY]: state });
}
