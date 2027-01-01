import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '../components/Dialog.jsx';
import { HabitDialog } from '../components/HabitDialog.jsx';
import { Icon, Logo } from '../components/Icon.jsx';
import { Menu } from '../components/Menu.jsx';
import { MonthTable } from '../components/MonthTable.jsx';
import { Notes } from '../components/Notes.jsx';
import { StatusScreen } from '../components/StatusScreen.jsx';
import { TodayView } from '../components/TodayView.jsx';
import { api } from '../api.js';
import { addMonths, longDay, monthLabel } from '../dates.js';

const REFRESH_MS = 60_000;

export function Dashboard({ onLoggedOut }) {
  // One answer of the server: { today, month, habits, notes }.
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  // The days whose save has no answer yet, as "habitId date".
  const [saving, setSaving] = useState(new Set());
  // What the phone shows. The laptop always shows the month.
  const [view, setView] = useState('today');
  const [dialog, setDialog] = useState(null);

  // The month to show. Undefined follows the current month, also past midnight.
  const wantedMonth = useRef(undefined);
  // Only the newest load may update the screen, so a slow answer can't replace a newer one.
  const latestLoad = useRef(0);
  const openSaves = useRef(0);

  const load = useCallback(async (month) => {
    wantedMonth.current = month;
    const id = ++latestLoad.current;
    const next = await api.getMonth(month);
    if (id === latestLoad.current) setData(next);
  }, []);

  // Keeps the screen true in the background. If it fails, the next action tells the user.
  const refresh = useCallback(() => {
    if (openSaves.current === 0) load(wantedMonth.current).catch(() => {});
  }, [load]);

  const firstLoad = useCallback(() => {
    setError('');
    load().catch((e) => setError(e.message));
  }, [load]);

  useEffect(() => {
    firstLoad();
    const refreshIfVisible = () => document.visibilityState === 'visible' && refresh();
    const timer = setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [firstLoad, refresh]);

  if (!data) return <StatusScreen error={error} onRetry={firstLoad} />;

  const { today, month, habits, notes } = data;
  const currentMonth = today.slice(0, 7);
  const active = habits.filter((h) => !h.archivedDate);

  function showMonth(next) {
    const wanted = next === currentMonth ? undefined : next;
    if (wanted === wantedMonth.current) return;
    load(wanted).then(
      () => setError(''),
      (e) => {
        if (wantedMonth.current !== wanted) return;
        wantedMonth.current = month === currentMonth ? undefined : month;
        // Today has nothing to show without the current month.
        if (month !== currentMonth) setView('month');
        setError(e.message);
      }
    );
  }

  const stepMonth = (delta) => showMonth(addMonths(wantedMonth.current ?? currentMonth, delta));

  function showView(next) {
    setView(next);
    if (next === 'today') showMonth(currentMonth);
  }

  // Runs one change and then shows what the server has. While a change is open, no older
  // load may update the screen. Gives true if the change was saved.
  async function save(change) {
    openSaves.current++;
    latestLoad.current++;
    try {
      await change();
      setError('');
      return true;
    } catch (e) {
      setError(`Not saved. ${e.message}`);
      return false;
    } finally {
      openSaves.current--;
      refresh();
    }
  }

  async function handleCheck(habit, date, done) {
    const key = `${habit.id} ${date}`;
    if (saving.has(key)) return;
    setSaving((prev) => new Set(prev).add(key));
    await save(async () => {
      const updated = await api.setCheck(habit.id, date, done);
      setData((prev) =>
        prev.month === month
          ? { ...prev, habits: prev.habits.map((h) => (h.id === updated.id ? updated : h)) }
          : prev
      );
    });
    setSaving((prev) => new Set([...prev].filter((k) => k !== key)));
  }

  // Shows the new order at once, because a drop that jumps back looks broken.
  async function saveOrder(field, belongs, ids, change) {
    const byId = new Map(data[field].map((item) => [item.id, item]));
    let cursor = 0;
    const ordered = data[field].map((item) => (belongs(item) ? byId.get(ids[cursor++]) : item));
    setData({ ...data, [field]: ordered });
    if (!(await save(change))) setData((prev) => ({ ...prev, [field]: data[field] }));
  }

  const confirmDelete = (habit) =>
    setDialog({
      title: 'Delete habit?',
      message: `This will permanently delete "${habit.name}" and all of its historical check data. This cannot be undone.`,
      confirmLabel: 'Delete',
      onConfirm: () => save(() => api.deleteHabit(habit.id)),
    });

  const confirmArchive = (habit) =>
    setDialog({
      title: 'Archive habit?',
      message: `"${habit.name}" will stop appearing in future months. This cannot be undone.`,
      confirmLabel: 'Archive',
      onConfirm: () => save(() => api.archiveHabit(habit.id)),
    });

  const confirmImport = (snapshot) =>
    setDialog({
      title: 'Replace all data?',
      message:
        'Importing will permanently replace all current habits, checks, goals, and notes with the contents of this file. This cannot be undone.',
      confirmLabel: 'Replace everything',
      onConfirm: () => save(() => api.importData(snapshot)),
    });

  const confirmDeleteNote = (note) =>
    setDialog({
      title: 'Delete note?',
      message: 'This note will be permanently deleted.',
      confirmLabel: 'Delete',
      onConfirm: () => save(() => api.deleteNote(note.id)),
    });

  async function submitHabit(habit, { name, goal, fullMonth }) {
    if (habit) await api.updateHabit(habit.id, { name, goal, fullMonth, month });
    else await api.createHabit(name, goal, fullMonth);
    refresh();
  }

  async function handleLogout() {
    try {
      await api.logout();
      onLoggedOut();
    } catch (e) {
      setError(e.message);
    }
  }

  const openNewHabit = () => setDialog({ form: true });
  const onlyOn = (name) => (view === name ? '' : 'max-md:hidden');

  return (
    <div className="min-h-dvh pb-24 md:pb-8">
      <header className="on-shell sticky top-0 z-40 flex min-h-16 items-center gap-2 bg-shell px-3 text-shell-ink md:gap-4 md:px-6">
        <Logo className="size-8 max-md:hidden" />
        <span className="text-lg font-bold max-md:hidden">Habit Tracker</span>

        <div className={`flex-1 md:hidden ${onlyOn('today')}`}>
          <p className="text-xl leading-tight font-bold">{longDay(today)}</p>
          {month === currentMonth && active.length > 0 && (
            <p className="text-sm text-shell-muted">
              {active.filter((h) => h.checkedDates.includes(today)).length} of {active.length} done
            </p>
          )}
        </div>

        <nav aria-label="Month" className={`flex flex-1 items-center md:justify-center ${onlyOn('month')}`}>
          <button
            type="button"
            onClick={() => stepMonth(-1)}
            aria-label="Previous month"
            className="flex size-11 items-center justify-center rounded-control hover:bg-shell-hover"
          >
            <Icon name="left" className="size-6" />
          </button>
          <h1 aria-live="polite" className="min-w-40 text-center text-xl font-bold md:min-w-48">
            {monthLabel(month)}
          </h1>
          <button
            type="button"
            onClick={() => stepMonth(1)}
            aria-label="Next month"
            className="flex size-11 items-center justify-center rounded-control hover:bg-shell-hover"
          >
            <Icon name="right" className="size-6" />
          </button>
        </nav>

        <button
          type="button"
          onClick={openNewHabit}
          className="min-h-11 rounded-control border border-shell-muted px-4 text-sm font-semibold hover:bg-shell-hover max-md:hidden"
        >
          + New Habit
        </button>
        <Menu onImport={confirmImport} onError={setError} onLogout={handleLogout} />
      </header>

      <main className="mx-auto max-w-[110rem] p-3 md:p-6">
        <div className={`md:hidden ${onlyOn('today')}`}>
          {month === currentMonth && (
            <TodayView
              habits={habits}
              today={today}
              saving={saving}
              onCheck={handleCheck}
              onNewHabit={openNewHabit}
            />
          )}
        </div>
        <div className={`flex flex-col gap-8 ${onlyOn('month')}`}>
          <div>
            <MonthTable
              habits={habits}
              month={month}
              today={today}
              view={view}
              saving={saving}
              onCheck={handleCheck}
              onEdit={(habit) => setDialog({ form: true, habit })}
              onReorder={(ids) =>
                saveOrder(
                  'habits',
                  (h) => !h.archivedDate,
                  ids,
                  () => api.reorderHabits(ids)
                )
              }
              onNewHabit={openNewHabit}
            />
            {habits.length > 0 && (
              <button type="button" onClick={openNewHabit} className="btn mt-3 w-full bg-surface md:hidden">
                + New Habit
              </button>
            )}
          </div>
          <Notes
            notes={notes}
            onCreate={(content) => save(() => api.createNote(month, content))}
            onSave={(note, content) => save(() => api.updateNote(note.id, content))}
            onDelete={confirmDeleteNote}
            onPin={(note) => save(() => api.pinNote(note.id, !note.pinned))}
            onReorder={(pinned, ids) =>
              saveOrder(
                'notes',
                (n) => n.pinned === pinned,
                ids,
                () => api.reorderNotes(month, pinned, ids)
              )
            }
          />
        </div>
      </main>

      {error && (
        <div
          role="alert"
          className="fixed inset-x-3 bottom-20 z-50 mx-auto flex max-w-md items-center gap-3 rounded-surface bg-danger py-2 pr-2 pl-4 font-semibold text-danger-ink md:bottom-6"
        >
          <span className="flex-1 wrap-anywhere">{error}</span>
          <button type="button" onClick={() => setError('')} className="min-h-11 px-3 underline">
            Dismiss
          </button>
        </div>
      )}

      <nav
        aria-label="View"
        className="on-shell fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 bg-shell pb-[env(safe-area-inset-bottom)] text-shell-muted md:hidden"
      >
        {[
          ['today', 'Today'],
          ['month', 'Month'],
        ].map(([name, label]) => (
          <button
            key={name}
            type="button"
            aria-current={view === name ? 'page' : undefined}
            onClick={() => showView(name)}
            className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-semibold aria-[current]:text-today"
          >
            <Icon name={name} className="size-6" />
            {label}
          </button>
        ))}
      </nav>

      {dialog?.form && (
        <HabitDialog
          habit={dialog.habit}
          onSubmit={(values) => submitHabit(dialog.habit, values)}
          onArchive={() => confirmArchive(dialog.habit)}
          onDelete={() => confirmDelete(dialog.habit)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.confirmLabel && <ConfirmDialog {...dialog} onClose={() => setDialog(null)} />}
    </div>
  );
}
