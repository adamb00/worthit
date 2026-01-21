import type { ProductContext, Verdict } from './types';

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function log10(x: number) {
  return Math.log(x) / Math.LN10;
}

function scoreFromBsr(bsr: number): number {
  // BSR: 1 → ~95, 100 → ~85, 1k → ~72, 10k → ~55, 100k → ~35
  const t = clamp(log10(bsr), 0, 5); // 1..100k
  const s = 95 - t * 12; // slope
  return clamp(Math.round(s), 0, 100);
}

function scoreFromReviews(reviews: number): number {
  // Reviews: 0 → ~95, 50 → ~85, 200 → ~72, 1k → ~55, 10k → ~35, 50k → ~25
  const t = clamp(log10(reviews + 1), 0, 5); // around 0..100k
  const s = 95 - t * 15;
  return clamp(Math.round(s), 0, 100);
}

export function computeVerdict(ctx: ProductContext): Verdict {
  const reasons: string[] = [];
  const bsr = ctx.bsr ?? null;
  const reviews = ctx.reviewCount ?? null;

  const demandScore = bsr == null ? 55 : scoreFromBsr(bsr);
  const compScore = reviews == null ? 55 : scoreFromReviews(reviews);

  if (bsr == null) reasons.push('No BSR: demand estimate is uncertain.');
  else reasons.push(`Demand score (BSR #${bsr}): ${demandScore}/100`);

  if (reviews == null)
    reasons.push('No review count: competition estimate is uncertain.');
  else reasons.push(`Competition score (${reviews} reviews): ${compScore}/100`);

  // weighting: demand 55%, competition 45%
  const score = clamp(
    Math.round(demandScore * 0.55 + compScore * 0.45),
    0,
    100
  );

  let level: Verdict['level'] = 'yellow';
  let title = 'Investigate further';

  if (score >= 70) {
    level = 'green';
    title = 'Worth a shot';
  } else if (score < 45) {
    level = 'red';
    title = 'Probably not';
  }

  return { level, score, title, reasons };
}
