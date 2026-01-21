import { formatMoney } from './shared/format';
import type { ProductContext, Verdict } from './shared/types';
import { saveItem, isSaved } from './shared/historyStorage';
import { useEffect, useState } from 'react';
import { bumpStat } from './shared/stats'; // InlinePanel.tsx-ben relatív út jó legyen

type InlinePanelProps = {
  ctx: ProductContext;
  verdict: Verdict;
  isPro: boolean;
  onDismiss: () => void;
  onRefresh: () => void;
};

const LEVEL_META: Record<
  Verdict['level'],
  { emoji: string; bar: string; title: string }
> = {
  green: {
    emoji: '🟢',
    bar: 'bg-emerald-600',
    title: 'text-emerald-700',
  },
  yellow: {
    emoji: '🟡',
    bar: 'bg-amber-500',
    title: 'text-amber-700',
  },
  red: {
    emoji: '🔴',
    bar: 'bg-red-600',
    title: 'text-red-700',
  },
};

export default function InlinePanel({
  ctx,
  verdict,
  isPro,
  onDismiss,
  onRefresh,
}: InlinePanelProps) {
  const level = LEVEL_META[verdict.level];
  const bsrText = ctx.bsr != null ? `BSR #${ctx.bsr}` : 'BSR ?';
  const reviewText = `${ctx.reviewCount ?? '?'} reviews`;

  const [saved, setSaved] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (ctx.asin) {
      isSaved(ctx.asin).then((v) => {
        if (alive) setSaved(v);
      });
    }
    return () => {
      alive = false;
    };
  }, [ctx.asin]);

  return (
    <div className='fixed right-4 bottom-4 z-2147483647 w-70 font-sans text-zinc-900'>
      <div className='overflow-hidden rounded-[14px] border border-black/10 bg-white/95 shadow-[0_12px_30px_rgba(0,0,0,0.18)]'>
        <div className='flex items-start justify-between gap-2 px-3 pt-3 pb-2'>
          <div>
            <div className='text-[13px] font-extrabold leading-tight'>
              WorthIt?
            </div>
            <div className='mt-1 text-[11px] text-zinc-500'>
              {level.emoji} <span className={level.title}>{verdict.title}</span>
            </div>
          </div>
          <button
            type='button'
            className='rounded px-1.5 text-base leading-none text-zinc-500 hover:text-zinc-700'
            title='Close'
            onClick={onDismiss}
          >
            ×
          </button>
        </div>

        <div className='px-3 pb-3'>
          <div className='inline-flex items-center gap-1 rounded-full border border-black/10 bg-white/70 px-2.5 py-1 text-[11px] font-extrabold'>
            {bsrText} · {reviewText}
          </div>

          <div className='mt-2 flex items-baseline justify-between'>
            <div className='text-[28px] font-black tabular-nums'>
              {verdict.score}
            </div>
            <div className='text-[11px] font-extrabold text-zinc-500'>
              / 100
            </div>
          </div>

          <div className='mt-2 h-2 w-full overflow-hidden rounded-full border border-black/5 bg-black/5'>
            <div
              className={`h-full ${level.bar}`}
              style={{ width: `${verdict.score}%` }}
            />
          </div>

          <div className='mt-2 grid gap-1 text-[11px] text-zinc-600'>
            {ctx.price != null && (
              <div>
                <b className='text-zinc-900'>Price:</b>{' '}
                {formatMoney(ctx.price, ctx.currency ?? null)}
              </div>
            )}
            {ctx.asin && (
              <div>
                <b className='text-zinc-900'>ASIN:</b> {ctx.asin}
              </div>
            )}
            {ctx.bsrCategory && (
              <div>
                <b className='text-zinc-900'>Category:</b> {ctx.bsrCategory}
              </div>
            )}
          </div>

          {isPro && verdict.reasons.length > 0 && (
            <div className='mt-2 text-[11px] text-zinc-600'>
              <div className='font-extrabold text-zinc-900'>Why:</div>
              <ul className='mt-1 list-disc space-y-1 pl-4'>
                {verdict.reasons.slice(0, 5).map((reason, index) => (
                  <li key={index}>{reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className='flex gap-2 border-t border-black/10 bg-zinc-50/80 px-3 py-2'>
          <button
            type='button'
            className='flex-1 rounded-xl border border-black/10 bg-white py-2 text-xs font-extrabold text-zinc-900 hover:bg-zinc-50'
            onClick={onRefresh}
          >
            Refresh
          </button>
          <button
            type='button'
            className='flex-1 rounded-xl border border-black/10 bg-white py-2 text-xs font-extrabold text-zinc-900 hover:bg-zinc-50'
            onClick={async () => {
              if (!ctx.asin) return;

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
              });

              if (res.ok) {
                setSaved(true);
                await bumpStat('saveClicks');
                setSaveMsg('Saved ✓');
                setTimeout(() => setSaveMsg(null), 1200);
              } else {
                setSaveMsg('Free limit reached (20).');
                setTimeout(() => setSaveMsg(null), 1800);
              }
            }}
          >
            {saved ? 'Saved' : 'Save'}
          </button>
          <button
            type='button'
            className='flex-1 rounded-xl border border-black/10 bg-zinc-900 py-2 text-xs font-extrabold text-white hover:bg-zinc-800'
            onClick={onDismiss}
          >
            Hide
          </button>
        </div>
        {saveMsg && (
          <div className='px-3 pb-3 text-[11px] font-bold text-zinc-600'>
            {saveMsg}
          </div>
        )}
      </div>
    </div>
  );
}
