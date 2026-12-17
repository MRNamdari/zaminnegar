export function toPersianNumber(n?: number | Intl.StringNumericLiteral): string {
  if(n === undefined || null) return ''
  return new Intl.NumberFormat('fa-IR').format(n);
}

export function faNum(arg?: number | string | null): string {
  if (arg === undefined || arg === null) return '';
  if (typeof arg === 'number')
    return arg.toLocaleString('fa-IR', { useGrouping: false });
  if (typeof arg === 'string')
    return arg.replaceAll(/[0]|([1-9]+)/gm, (m) => faNum(Number(m)));
  else return String(arg);
}

export function formatHistoryDate(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();

  const diff = now.getTime() - date.getTime();

  const isToday = date.toDateString() === now.toDateString();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (isToday) {
    const formatter = new Intl.RelativeTimeFormat('fa-IR', {
      numeric: 'always',
    });

    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));

    if (minutes < 1) return 'لحظاتی پیش';
    if (minutes < 60) return formatter.format(-minutes, 'minute');
    return formatter.format(-hours, 'hour');
  }

  if (isYesterday) return 'دیروز';

  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}