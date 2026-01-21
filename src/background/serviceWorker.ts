import { getStats } from '../shared/stats';

chrome.runtime.onInstalled.addListener(async () => {
  // stats lazy-init (ha már létezik, nem írja felül)
  await getStats();

  // ide később jöhet:
  // - defaults
  // - migrations
  // - license check
  // - feature flags
  console.log('[WorthIt] installed / updated');
});
