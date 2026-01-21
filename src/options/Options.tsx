import { useEffect, useMemo, useState } from 'react';
import { clearSaved, listSaved, removeSaved } from '../shared/historyStorage';
import { getStats } from '../shared/stats';
import type { SavedItem, WorthItStats } from '../shared/types';

export default function Options() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'green' | 'yellow' | 'red'>(
    'all'
  );
  const [_, setStats] = useState<WorthItStats | null>(null);

  async function refreshStats() {
    const s = await getStats();
    setStats(s);
  }

  useEffect(() => {
    refreshStats();
  }, []);

  async function refresh() {
    const data = await listSaved();
    setItems(data);
  }

  useEffect(() => {
    refresh();
  }, []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return items.filter((x) => {
      const okLevel = filter === 'all' ? true : x.verdictLevel === filter;
      const okQuery =
        !query ||
        x.asin.toLowerCase().includes(query) ||
        (x.title ?? '').toLowerCase().includes(query);
      return okLevel && okQuery;
    });
  }, [items, q, filter]);

  return (
    <div className='min-h-screen p-6 font-sans text-zinc-900'>
      <div className='max-w-3xl mx-auto'>
        <div className='flex items-start justify-between gap-4'>
          <div>
            <div className='text-2xl font-extrabold'>WorthIt? History</div>
            <div className='text-sm text-zinc-600 mt-1'>
              Saved products for quick follow-up.
            </div>
          </div>
          <button
            onClick={async () => {
              await clearSaved();
              await refresh();
            }}
            className='rounded-xl border border-zinc-200 bg-white px-4 py-2 font-bold hover:bg-zinc-50'
          >
            Clear all
          </button>
        </div>

        <div className='mt-4 flex gap-2'>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder='Search by ASIN or title…'
            className='flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 font-medium'
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className='rounded-xl border border-zinc-200 bg-white px-3 py-2 font-bold'
          >
            <option value='all'>All</option>
            <option value='green'>Green</option>
            <option value='yellow'>Yellow</option>
            <option value='red'>Red</option>
          </select>
        </div>

        <div className='mt-4 space-y-2'>
          {filtered.length === 0 ? (
            <div className='rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600'>
              No saved items yet.
            </div>
          ) : (
            filtered.map((x) => (
              <div
                key={x.asin}
                className='rounded-xl border border-zinc-200 bg-white p-4'
              >
                <div className='flex items-start justify-between gap-3'>
                  <div>
                    <div className='font-extrabold'>
                      {x.title ?? '(No title)'}
                    </div>
                    <div className='text-xs text-zinc-600 mt-1'>
                      ASIN: <b className='text-zinc-900'>{x.asin}</b> · Score:{' '}
                      <b className='text-zinc-900'>{x.verdictScore}</b> ·{' '}
                      {x.verdictLevel.toUpperCase()}
                    </div>
                    <div className='text-xs text-zinc-500 mt-1'>
                      {new Date(x.savedAt).toLocaleString()}
                    </div>
                  </div>

                  <div className='flex gap-2'>
                    <button
                      onClick={() => chrome.tabs.create({ url: x.url })}
                      className='rounded-lg bg-zinc-900 text-white px-3 py-2 text-xs font-extrabold hover:bg-zinc-800'
                    >
                      Open
                    </button>
                    <button
                      onClick={async () => {
                        await removeSaved(x.asin);
                        await refresh();
                      }}
                      className='rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-extrabold hover:bg-zinc-50'
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
