import { Icon } from './Icon.jsx';
import { Progress } from './Progress.jsx';
import { NoHabits } from './NoHabits.jsx';

export function TodayView({ habits, today, saving, onCheck, onNewHabit }) {
  const active = habits.filter((h) => !h.archivedDate);
  if (active.length === 0) return <NoHabits onNewHabit={onNewHabit} />;

  return (
    <ul className="flex flex-col gap-1.5">
      {active.map((habit) => {
        const done = habit.checkedDates.includes(today);
        const isSaving = saving.has(`${habit.id} ${today}`);
        return (
          <li key={habit.id} style={{ '--habit': habit.color }}>
            <button
              type="button"
              aria-pressed={done}
              aria-busy={isSaving}
              onClick={() => onCheck(habit, today, !done)}
              className="flex min-h-18 w-full touch-manipulation items-center gap-4 rounded-surface border border-line bg-surface py-2 pr-3 pl-4 text-left active:bg-band"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-lg leading-snug font-semibold wrap-anywhere">{habit.name}</span>
                <Progress habit={habit} />
              </span>
              <span
                className={`flex size-13 shrink-0 items-center justify-center rounded-surface ${
                  done ? 'habit-fill' : 'border-2 border-(--habit)'
                } ${isSaving ? 'habit-saving' : ''}`}
              >
                {done && <Icon name="check" className="size-8" strokeWidth={3} />}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
