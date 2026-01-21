export function formatMoney(value: number, currency: string | null): string {
  const cur = currency ?? 'USD';
  try {
    // HU formátum: 34 267,67
    return new Intl.NumberFormat('hu-HU', {
      style: 'currency',
      currency: cur.length === 3 ? cur : 'USD',
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    // fallback
    return `${value.toFixed(2)} ${currency ?? ''}`.trim();
  }
}
