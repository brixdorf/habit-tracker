export function NoHabits({ onNewHabit }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-surface border border-line bg-surface px-6 py-14 text-center">
      <p className="max-w-sm text-muted">
        No habits yet. Create your first habit by clicking on{' '}
        <span className="font-semibold text-ink">+ New Habit</span>.
      </p>
      <button type="button" onClick={onNewHabit} className="btn btn-primary">
        + New Habit
      </button>
    </div>
  );
}
