const asUTC = (date) => new Date(`${date}T00:00:00Z`);

const format = (date, options) => asUTC(date).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });

export const weekday = (date) => format(date, { weekday: 'short' });
export const longDay = (date) => format(date, { weekday: 'long', day: 'numeric', month: 'long' });
export const monthLabel = (month) => format(`${month}-01`, { month: 'long', year: 'numeric' });

export const dayNumber = (date) => Number(date.slice(8));

export function addMonths(month, delta) {
  const d = asUTC(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + delta);
  return d.toISOString().slice(0, 7);
}

export function monthDays(month) {
  const [year, number] = month.split('-').map(Number);
  const total = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return Array.from({ length: total }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
}
