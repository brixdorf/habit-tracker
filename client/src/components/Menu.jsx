import { useRef, useState } from 'react';
import { api } from '../api.js';
import { currentTheme, setTheme } from '../theme.js';
import { Icon } from './Icon.jsx';

const THEMES = { system: 'System', light: 'Light', dark: 'Dark' };

export function ThemePicker() {
  const [theme, setShown] = useState(currentTheme);
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">Theme</legend>
      <div className="flex rounded-control border border-edge">
        {Object.entries(THEMES).map(([value, label]) => (
          <label
            key={value}
            className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-[5px] px-3 text-sm has-checked:bg-accent has-checked:font-semibold has-checked:text-accent-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent md:min-h-9"
          >
            <input
              type="radio"
              name="theme"
              className="sr-only"
              checked={theme === value}
              onChange={() => {
                setTheme(value);
                setShown(value);
              }}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const itemClass =
  'flex min-h-11 w-full items-center rounded-control px-3 text-left hover:bg-band md:min-h-10';

export function Menu({ onImport, onError, onLogout }) {
  const menu = useRef(null);
  const fileInput = useRef(null);

  async function handleExport() {
    menu.current.hidePopover();
    try {
      const res = await api.exportData();
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = res.headers.get('content-disposition').match(/filename="(.+)"/)[1];
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleFileChosen(e) {
    const file = e.target.files[0];
    e.target.value = '';
    menu.current.hidePopover();
    if (!file) return;
    try {
      onImport(JSON.parse(await file.text()));
    } catch {
      onError('That file is not valid JSON.');
    }
  }

  return (
    <>
      <button
        type="button"
        popoverTarget="menu"
        aria-label="Menu"
        className="flex size-11 items-center justify-center rounded-control hover:bg-shell-hover"
      >
        <Icon name="menu" className="size-6" />
      </button>
      <div
        id="menu"
        ref={menu}
        popover="auto"
        className="fixed inset-auto top-16 right-3 m-0 w-72 rounded-surface border border-line bg-surface p-3 text-ink shadow-lg shadow-black/20 md:right-6"
      >
        <ThemePicker />
        <div className="mt-3 border-t border-line pt-2">
          <button type="button" onClick={handleExport} className={itemClass}>
            Export
          </button>
          <button type="button" onClick={() => fileInput.current.click()} className={itemClass}>
            Import
          </button>
          <button type="button" onClick={onLogout} className={itemClass}>
            Log out
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json"
          onChange={handleFileChosen}
          className="hidden"
        />
      </div>
    </>
  );
}
