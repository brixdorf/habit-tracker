// index.html reads the same key to set the theme before the app loads.
const STORAGE_KEY = 'habit-tracker-theme-preference';
const meta = document.querySelector('meta[name="color-scheme"]');

export const currentTheme = () => (meta.content === 'light dark' ? 'system' : meta.content);

export function setTheme(theme) {
  meta.content = theme === 'system' ? 'light dark' : theme;
  try {
    if (theme === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Blocked storage: the choice lasts until the page closes.
  }
}
