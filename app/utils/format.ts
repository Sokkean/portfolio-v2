/** Auto-imported formatting helpers. */

export function formatDate(value: string | Date | null | undefined, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }): string {
  if (!value) return '';
  return new Intl.DateTimeFormat('en', options).format(new Date(value));
}

export function formatMonthYear(value: string | Date | null | undefined): string {
  return formatDate(value, { month: 'short', year: 'numeric' });
}

/** "2 yrs 3 mos" between two dates (end = today when missing). */
export function formatDuration(start: string | Date, end?: string | Date | null): string {
  const from = new Date(start);
  const to = end ? new Date(end) : new Date();
  let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth()) + 1;
  months = Math.max(1, months);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years && `${years} yr${years > 1 ? 's' : ''}`, rest && `${rest} mo${rest > 1 ? 's' : ''}`].filter(Boolean).join(' ');
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function isExternal(href: string): boolean {
  return /^(https?:|mailto:|tel:)/.test(href);
}
