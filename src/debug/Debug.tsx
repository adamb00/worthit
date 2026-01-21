import { useEffect, useState } from 'react';
import type { WorthItStats } from '../shared/types';
import { getStats, resetStats } from '../shared/stats';

export default function Debug() {
  const [stats, setStats] = useState<WorthItStats | null>(null);

  async function refresh() {
    const s = await getStats();
    setStats(s);
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <div className='min-h-screen p-6 font-sans text-zinc-900'>
      <div className='mx-auto max-w-2xl'>
        <div className='flex items-start justify-between gap-3'>
          <div>
            <div className='text-2xl font-extrabold'>WorthIt? Debug</div>
            <div className='mt-1 text-sm text-zinc-600'>
              Local-only usage stats (no tracking sent anywhere).
            </div>
          </div>
          <div className='flex gap-2'>
            <button
              className='rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-extrabold hover:bg-zinc-50'
              onClick={refresh}
            >
              Refresh
            </button>
            <button
              className='rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-extrabold hover:bg-zinc-50'
              onClick={async () => {
                await resetStats();
                await refresh();
              }}
            >
              Reset
            </button>
          </div>
        </div>

        <div className='mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4'>
          {!stats ? (
            <div className='text-sm text-zinc-600'>Loading…</div>
          ) : (
            <div className='grid gap-2 text-sm text-zinc-700'>
              <div>
                <b className='text-zinc-900'>Installed:</b>{' '}
                {new Date(stats.installedAt).toLocaleString()}
              </div>
              <div>
                <b className='text-zinc-900'>Inline shown:</b>{' '}
                {stats.inlineShown}
              </div>
              <div>
                <b className='text-zinc-900'>Popup shown:</b>{' '}
                {stats.popupShown}
              </div>
              <div>
                <b className='text-zinc-900'>Save clicks:</b> {stats.saveClicks}
              </div>
              <div>
                <b className='text-zinc-900'>History opened:</b>{' '}
                {stats.historyOpened}
              </div>

              {stats.lastInlineAt && (
                <div>
                  <b className='text-zinc-900'>Last inline:</b>{' '}
                  {new Date(stats.lastInlineAt).toLocaleString()}
                </div>
              )}
              {stats.lastPopupAt && (
                <div>
                  <b className='text-zinc-900'>Last popup:</b>{' '}
                  {new Date(stats.lastPopupAt).toLocaleString()}
                </div>
              )}
              {stats.lastSaveAt && (
                <div>
                  <b className='text-zinc-900'>Last save:</b>{' '}
                  {new Date(stats.lastSaveAt).toLocaleString()}
                </div>
              )}
              {stats.lastHistoryAt && (
                <div>
                  <b className='text-zinc-900'>Last history:</b>{' '}
                  {new Date(stats.lastHistoryAt).toLocaleString()}
                </div>
              )}
            </div>
          )}
        </div>

        <div className='mt-4 text-xs text-zinc-500'>
          Tip: Open this page at <b>chrome-extension://EXT_ID/debug.html</b>
        </div>
      </div>
    </div>
  );
}
