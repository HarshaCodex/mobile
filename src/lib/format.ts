const DAY_MS = 86_400_000;

export function relativeDate(iso: string): string {
  const then = new Date(iso);
  const days = Math.floor((Date.now() - then.getTime()) / DAY_MS);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return then.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Surfaces the retention window in the UI. Users should be able to see that a
 * completed list is on its way out rather than discovering it vanished.
 */
export function purgeNotice(purgeAfter: string | null): string | null {
  if (!purgeAfter) return null;
  const ms = new Date(purgeAfter).getTime() - Date.now();
  if (ms <= 0) return 'Clearing soon';
  const days = Math.ceil(ms / DAY_MS);
  return days === 1 ? 'Clears tomorrow' : `Clears in ${days} days`;
}

export function formatQuantity(quantity: number, unit: string): string | null {
  if (quantity === 1 && unit === 'pc') return null;
  const n = Number.isInteger(quantity) ? String(quantity) : quantity.toFixed(2).replace(/0+$/, '');
  return unit === 'pc' ? `×${n}` : `${n} ${unit}`;
}
