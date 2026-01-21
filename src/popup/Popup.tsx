import { useEffect, useMemo, useState } from 'react';
import { APP } from '../shared/config';
import { formatMoney } from '../shared/format';
import { getUserState, setUserState } from '../shared/storage';
import type {
  ProductContext,
  UiStatus,
  UserState,
  Verdict,
} from '../shared/types';
import { computeVerdict } from '../shared/verdict';

import { saveItem, isSaved, removeSaved } from '../shared/historyStorage';
import type { SavedItem } from '../shared/types';
import { bumpStat } from '../shared/stats';

function PlanBadge({ plan }: { plan: UserState['plan'] }) {
  const cls =
    plan === 'pro'
      ? 'bg-emerald-600 text-white border-emerald-700'
      : 'bg-zinc-50 text-zinc-900 border-zinc-200';
  return (
    <span
      className={`text-[11px] font-extrabold px-2 py-1 rounded-full border ${cls}`}
    >
      {plan.toUpperCase()}
    </span>
  );
}

function levelStyles(level: Verdict['level']) {
  if (level === 'green') {
    return {
      card: 'border-emerald-200 bg-emerald-50',
      bar: 'bg-emerald-600',
      title: 'text-emerald-900',
    };
  }
  if (level === 'red') {
    return {
      card: 'border-red-200 bg-red-50',
      bar: 'bg-red-600',
      title: 'text-red-900',
    };
  }
  return {
    card: 'border-amber-200 bg-amber-50',
    bar: 'bg-amber-600',
    title: 'text-amber-900',
  };
}

export default function Popup() {
  const [user, setUser] = useState<UserState | null>(null);
  const [status, setStatus] = useState<UiStatus>({ kind: 'idle' });
  const [ctx, setCtx] = useState<ProductContext | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [saved, setSaved] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const canSave = Boolean(ctx?.asin && verdict);

  async function handleSave() {
    if (!ctx?.asin || !verdict) return;

    const res = await saveItem({
      asin: ctx.asin,
      title: ctx.title ?? null,
      url: ctx.url,
      price: ctx.price ?? null,
      currency: ctx.currency ?? null,
      reviewCount: ctx.reviewCount ?? null,
      bsr: ctx.bsr ?? null,
      bsrCategory: ctx.bsrCategory ?? null,
      verdictLevel: verdict.level,
      verdictScore: verdict.score,
      savedAt: Date.now(),
    } as SavedItem);

    if (res.ok) {
      setSaved(true);
      await bumpStat('saveClicks');
      setSaveMsg('Saved ✓');
      setTimeout(() => setSaveMsg(null), 1200);
    } else {
      setSaveMsg('Free limit reached (20).');
      setTimeout(() => setSaveMsg(null), 1800);
    }
  }

  async function handleRemove() {
    if (!ctx?.asin) return;
    await removeSaved(ctx.asin);
    setSaved(false);
    setSaveMsg('Removed');
    setTimeout(() => setSaveMsg(null), 1200);
  }

  async function openHistory() {
    await bumpStat('historyOpened');
    chrome.runtime.openOptionsPage();
  }

  useEffect(() => {
    void bumpStat('popupShown');
  }, []);

  useEffect(() => {
    getUserState()
      .then(setUser)
      .catch(() =>
        setStatus({
          kind: 'error',
          message: "Couldn't load settings.",
        })
      );
  }, []);

  useEffect(() => {
    let alive = true;

    const asin = ctx?.asin ?? null;
    if (!asin) {
      setSaved(false);
      return;
    }

    isSaved(asin).then((v) => {
      if (alive) setSaved(v);
    });

    return () => {
      alive = false;
    };
  }, [ctx?.asin]);

  const isPro = useMemo(() => user?.plan === 'pro', [user]);

  async function analyze() {
    try {
      setStatus({ kind: 'loading' });
      setCtx(null);
      setVerdict(null);

      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (!tab?.id) {
        setStatus({
          kind: 'error',
          message: "Couldn't find the active tab.",
        });
        return;
      }

      const res = await chrome.tabs.sendMessage(tab.id, {
        type: 'WORTHIT_GET_CONTEXT',
      });

      if (!res?.ok) {
        setStatus({
          kind: 'error',
          message: 'No response from the page.',
        });
        return;
      }

      const data = res.data as ProductContext;
      setCtx(data);

      if (!data.asin) {
        setStatus({
          kind: 'error',
          message:
            "This doesn't look like an Amazon product page (no ASIN found).",
        });
        return;
      }

      const v = computeVerdict(data);
      setVerdict(v);

      setStatus({ kind: 'ok', message: 'Data loaded from the page.' });
    } catch {
      setStatus({
        kind: 'error',
        message:
          "Couldn't read the data. Open an Amazon product page and try again.",
      });
    }
  }

  async function togglePlanDemo() {
    if (!user) return;
    const next: UserState = {
      ...user,
      plan: user.plan === 'free' ? 'pro' : 'free',
    };
    await setUserState(next);
    setUser(next);
  }

  const priceText =
    ctx?.price != null ? formatMoney(ctx.price, ctx.currency ?? null) : null;

  return (
    <div className='w-90 p-4 font-sans text-zinc-900'>
      <header className='flex items-start justify-between gap-3 mb-3'>
        <div>
          <div className='text-lg font-extrabold leading-tight'>{APP.name}</div>
          <div className='text-xs text-zinc-500'>
            Amazon product sanity check
          </div>
        </div>
        {user ? (
          <PlanBadge plan={user.plan} />
        ) : (
          <span className='text-xs text-zinc-500'>…</span>
        )}
      </header>

      <button
        onClick={analyze}
        disabled={status.kind === 'loading'}
        className='w-full rounded-xl bg-zinc-900 text-white font-extrabold py-2.5 hover:bg-zinc-800 active:scale-[0.98] transition disabled:opacity-60 disabled:cursor-not-allowed'
      >
        {status.kind === 'loading' ? 'Analyzing...' : 'Worth it?'}
      </button>

      <div className='mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3'>
        {status.kind === 'idle' && (
          <>
            <div className='font-extrabold mb-1'>Ready</div>
            <div className='text-xs text-zinc-600'>
              Open an Amazon product page, then press the button.
            </div>
          </>
        )}

        {status.kind === 'loading' && (
          <>
            <div className='font-extrabold mb-1'>Working</div>
            <div className='text-xs text-zinc-600'>
              Crunching the numbers...
            </div>
          </>
        )}

        {status.kind === 'ok' && (
          <>
            <div className='font-extrabold mb-1 text-emerald-700'>OK</div>
            <div className='text-xs text-zinc-700'>{status.message}</div>
          </>
        )}

        {status.kind === 'error' && (
          <>
            <div className='font-extrabold mb-1 text-red-700'>Error</div>
            <div className='text-xs text-zinc-700'>{status.message}</div>
          </>
        )}

        {ctx?.asin && (
          <div className='mt-2 text-xs text-zinc-700 space-y-1'>
            <div>
              <b>ASIN:</b> {ctx.asin}
            </div>
            {priceText && (
              <div>
                <b>Price:</b> {priceText}
              </div>
            )}
            {ctx.reviewCount != null && (
              <div>
                <b>Review:</b> {ctx.reviewCount}
              </div>
            )}
            {ctx.bsr != null && (
              <div>
                <b>BSR:</b> #{ctx.bsr}{' '}
                {ctx.bsrCategory ? `in ${ctx.bsrCategory}` : ''}
              </div>
            )}
          </div>
        )}
      </div>

      {/* VERDICT CARD */}
      {verdict && (
        <div
          className={`mt-3 rounded-xl border p-3 ${
            levelStyles(verdict.level).card
          }`}
        >
          <div className={`font-extrabold ${levelStyles(verdict.level).title}`}>
            {verdict.level === 'green'
              ? '🟢 '
              : verdict.level === 'yellow'
              ? '🟡 '
              : '🔴 '}
            {verdict.title}
          </div>

          <div className='mt-2 flex items-center justify-between'>
            <div className='text-3xl font-extrabold tabular-nums'>
              {verdict.score}
            </div>
            <div className='text-xs font-bold text-zinc-700'>/ 100</div>
          </div>

          <div className='mt-2 h-2 w-full rounded-full bg-white/60 border border-black/5 overflow-hidden'>
            <div
              className={`h-full ${levelStyles(verdict.level).bar}`}
              style={{ width: `${verdict.score}%` }}
            />
          </div>

          {!isPro ? (
            <div className='mt-3 rounded-lg border border-black/10 bg-white/50 p-2'>
              <div className='text-xs font-extrabold'>Pro insights</div>
              <div className='text-xs text-zinc-700 mt-1'>
                On Free you only see the score. Pro adds the reasons, extra
                metrics, and export.
              </div>
              <button
                onClick={togglePlanDemo}
                className='mt-2 w-full rounded-lg bg-zinc-900 text-white text-xs font-extrabold py-2 hover:bg-zinc-800'
              >
                Unlock Pro (demo)
              </button>
            </div>
          ) : (
            <>
              <ul className='mt-3 text-xs text-zinc-800 list-disc pl-4 space-y-1'>
                {verdict.reasons.slice(0, 6).map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <div className='h-px bg-zinc-200 my-3' />

      <div className='mt-3 flex gap-2'>
        {!saved ? (
          <>
            <button
              type='button'
              className='flex-1 rounded-xl border border-zinc-200 bg-zinc-900 py-2 text-xs font-extrabold text-white hover:bg-zinc-800 disabled:opacity-60'
              onClick={handleSave}
              disabled={!canSave}
            >
              Save
            </button>

            <button
              type='button'
              className='flex-1 rounded-xl border border-zinc-200 bg-white py-2 text-xs font-extrabold text-zinc-900 hover:bg-zinc-50'
              onClick={openHistory}
            >
              Open History
            </button>
          </>
        ) : (
          <>
            <div className='flex-1 rounded-xl border border-zinc-200 bg-zinc-50 py-2 text-center text-xs font-extrabold text-zinc-700'>
              Saved ✓
            </div>

            <button
              type='button'
              className='flex-1 rounded-xl border border-zinc-200 bg-white py-2 text-xs font-extrabold text-zinc-900 hover:bg-zinc-50'
              onClick={openHistory}
            >
              Open History
            </button>

            <button
              type='button'
              className='flex-1 rounded-xl border border-zinc-200 bg-white py-2 text-xs font-extrabold text-zinc-900 hover:bg-zinc-50'
              onClick={handleRemove}
            >
              Remove
            </button>
          </>
        )}
      </div>

      {saveMsg && (
        <div className='mt-2 text-center text-[11px] font-bold text-zinc-600'>
          {saveMsg}
        </div>
      )}

      <footer className='mt-3 flex justify-end'>
        <span className='text-[11px] text-zinc-500'>v{APP.version}</span>
      </footer>
    </div>
  );
}
