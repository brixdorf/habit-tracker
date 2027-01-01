import { useId, useState } from 'react';
import { Dialog, closeDialog } from './Dialog.jsx';

export function HabitDialog({ habit, onSubmit, onArchive, onDelete, onClose }) {
  const [name, setName] = useState(habit?.name ?? '');
  const [goal, setGoal] = useState(String(habit?.storedGoal ?? ''));
  const [fullMonth, setFullMonth] = useState(habit?.fullMonth ?? false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const ids = { name: useId(), goal: useId(), fullMonth: useId(), fullMonthHint: useId() };

  async function handleSubmit(e) {
    e.preventDefault();
    const dialog = e.currentTarget.closest('dialog');
    const goalNumber = Number(goal);
    const goalIsValid = Number.isInteger(goalNumber) && goalNumber > 0;

    if (!name.trim()) return setError('Please enter a habit name.');
    // A Full Month habit doesn't use the numeric goal, but any goal already set is kept
    // for if Full Month is turned off later.
    if (!fullMonth && !goalIsValid) return setError('Goal must be a positive whole number.');

    setError('');
    setSubmitting(true);
    try {
      await onSubmit({ name, goal: goalIsValid ? goalNumber : undefined, fullMonth });
      dialog.close();
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <Dialog title={habit ? 'Edit habit' : 'New habit'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div>
          <label htmlFor={ids.name} className="mb-1 block text-sm font-semibold">
            Name
          </label>
          <input
            id={ids.name}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-first-focus
            className="field"
          />
        </div>
        <div>
          <label htmlFor={ids.goal} className="mb-1 block text-sm font-semibold">
            Monthly goal (days)
          </label>
          <input
            id={ids.goal}
            type="number"
            inputMode="numeric"
            min="1"
            value={goal}
            disabled={fullMonth}
            onChange={(e) => setGoal(e.target.value)}
            className="field"
          />
        </div>
        <label htmlFor={ids.fullMonth} className="flex items-start gap-3">
          <input
            id={ids.fullMonth}
            type="checkbox"
            checked={fullMonth}
            onChange={(e) => setFullMonth(e.target.checked)}
            aria-describedby={ids.fullMonthHint}
            className="mt-0.5 size-5 shrink-0"
          />
          <span>
            <span className="block text-sm font-semibold">Full Month</span>
            <span id={ids.fullMonthHint} className="text-sm text-muted">
              The month only counts as achieved if this is done every single day.
            </span>
          </span>
        </label>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={closeDialog} className="btn">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            {habit ? 'Save' : 'Create'}
          </button>
        </div>
        {habit && (
          <div className="flex gap-2 border-t border-line pt-4">
            {!habit.archivedDate && (
              <button type="button" onClick={onArchive} className="btn">
                Archive
              </button>
            )}
            <button type="button" onClick={onDelete} className="btn btn-danger">
              Delete
            </button>
          </div>
        )}
      </form>
    </Dialog>
  );
}
