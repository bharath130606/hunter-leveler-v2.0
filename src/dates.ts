// A session owns its local calendar day. Never interpret a stored day as local midnight.
export function localDay(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}
export function validDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < '1900-01-01') return false;
  const value = Date.parse(day);
  return Number.isFinite(value) && new Date(value).toISOString().slice(0, 10) === day;
}
export function addDays(day: string, offset: number) {
  return new Date(Date.parse(day) + offset * 86400000).toISOString().slice(0, 10);
}
export function distance(start: string, end: string) {
  return (Date.parse(end) - Date.parse(start)) / 86400000;
}
export function monday(day: string) {
  return addDays(day, -((new Date(day).getUTCDay() + 6) % 7));
}
const styles = {
  full: { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
  short: { month: 'short', day: 'numeric' },
  long: { month: 'short', day: 'numeric', year: 'numeric' },
  month: { month: 'short' },
  yearMonth: { month: 'long', year: 'numeric' },
} as const;
const formats = Object.fromEntries(
  Object.entries(styles).map(([key, opt]) => [
    key,
    new Intl.DateTimeFormat('en-US', { ...opt, timeZone: 'UTC' }),
  ]),
);
export function dateLabel(day: string, style: keyof typeof styles = 'long') {
  return formats[style].format(new Date(day));
}
export function when(day: string, today: string) {
  return day === today
    ? 'Today'
    : day === addDays(today, -1)
      ? 'Yesterday'
      : dateLabel(day, day.slice(0, 4) === today.slice(0, 4) ? 'short' : 'long');
}
export function greeting(hour: number) {
  return hour < 5 || hour >= 17 ? 'Good evening' : hour < 12 ? 'Good morning' : 'Good afternoon';
}
