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

// Each day of the month with the number of its week, where weeks start on Monday.
export function monthDays(month) {
  const first = asUTC(`${month}-01`);
  const total = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7;
  return Array.from({ length: total }, (_, i) => ({
    date: `${month}-${String(i + 1).padStart(2, '0')}`,
    week: Math.floor((i + offset) / 7),
  }));
}
