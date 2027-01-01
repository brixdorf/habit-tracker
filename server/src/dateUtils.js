const IST_OFFSET_MS = (5 * 60 + 30) * 60000;

export function todayIST() {
  return new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function currentMonthIST() {
  return dateMonth(todayIST());
}

export function daysInMonth(monthStr) {
  const [year, month] = monthStr.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function dateMonth(dateStr) {
  return dateStr.slice(0, 7);
}

export function dayOfMonth(dateStr) {
  return Number(dateStr.slice(8, 10));
}

export function isValidMonth(monthStr) {
  return typeof monthStr === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthStr);
}

export function isValidDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  if (!isValidMonth(dateMonth(dateStr))) return false;
  const day = dayOfMonth(dateStr);
  return day >= 1 && day <= daysInMonth(dateMonth(dateStr));
}
