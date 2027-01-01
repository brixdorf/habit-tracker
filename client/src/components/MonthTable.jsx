import { useLayoutEffect, useRef } from 'react';
import { verticalListSortingStrategy } from '@dnd-kit/sortable';
import { SortableGroup, useSortableItem } from './SortableGroup.jsx';
import { Icon } from './Icon.jsx';
import { NoHabits } from './NoHabits.jsx';
import { Progress } from './Progress.jsx';
import { dayNumber, monthDays, weekday } from '../dates.js';

const band = (week) => (week % 2 ? 'bg-band' : 'bg-surface');

export function MonthTable({ habits, month, today, view, saving, onCheck, onEdit, onReorder, onNewHabit }) {
  const scroller = useRef(null);
  const days = monthDays(month);
  const isEmpty = habits.length === 0;

  // The days up to today matter most, so today starts near the right edge. The view is a
  // dependency because a hidden table on the phone cannot scroll.
  useLayoutEffect(() => {
    const box = scroller.current;
    const cell = box?.querySelector('[data-today]');
    if (!box) return;
    box.scrollLeft = 0;
    if (cell) {
      box.scrollLeft =
        cell.getBoundingClientRect().right - box.getBoundingClientRect().right + cell.offsetWidth;
    }
  }, [month, today, view, isEmpty]);

  if (isEmpty) return <NoHabits onNewHabit={onNewHabit} />;

  return (
    <div ref={scroller} className="overflow-x-auto rounded-surface border border-line bg-surface">
      <SortableGroup
        ids={habits.filter((h) => !h.archivedDate).map((h) => h.id)}
        strategy={verticalListSortingStrategy}
        onReorder={onReorder}
      >
        <table
          className="month-table border-collapse md:w-full md:table-fixed"
          style={{ '--days': days.length }}
        >
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-20 bg-surface max-md:hidden md:w-72">
                <span className="sr-only">Habit</span>
              </th>
              {days.map(({ date, week }) => (
                <th
                  key={date}
                  scope="col"
                  data-today={date === today || undefined}
                  className={`py-2 text-xs leading-tight font-medium text-muted md:w-8 ${band(week)}`}
                >
                  <span
                    className={`mx-auto flex w-fit min-w-7 flex-col items-center rounded-control px-0.5 py-1 ${
                      date === today ? 'bg-today text-today-ink' : ''
                    }`}
                  >
                    {weekday(date)}
                    <span className="text-sm font-bold">{dayNumber(date)}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {habits.map((habit) => (
              <HabitRow
                key={habit.id}
                habit={habit}
                days={days}
                today={today}
                saving={saving}
                onCheck={onCheck}
                onEdit={onEdit}
              />
            ))}
          </tbody>
        </table>
      </SortableGroup>
    </div>
  );
}

function HabitRow({ habit, days, today, saving, onCheck, onEdit }) {
  const archived = Boolean(habit.archivedDate);
  const { itemProps, handle } = useSortableItem(habit.id, archived);
  const checked = new Set(habit.checkedDates);

  return (
    <tr
      {...itemProps}
      style={{ ...itemProps.style, '--habit': habit.color }}
      className="border-t border-line data-dragging:relative data-dragging:z-30 data-dragging:opacity-90"
    >
      <th scope="row" className="sticky left-0 z-10 bg-surface text-left font-normal">
        <span className="flex items-center gap-1 py-1.5 md:pr-2">
          {archived ? <span className="w-11 shrink-0 md:w-8" /> : handle}
          <span className="min-w-0 flex-1">
            <span
              className={`block leading-snug font-semibold wrap-anywhere ${archived ? 'text-muted' : ''}`}
            >
              {habit.name}
            </span>
            <Progress habit={habit} />
          </span>
          <button
            type="button"
            onClick={() => onEdit(habit)}
            aria-label={`Edit ${habit.name}`}
            className="btn-icon"
          >
            <Icon name="edit" className="size-4" />
          </button>
        </span>
      </th>
      {days.map(({ date, week }, i) => {
        const done = checked.has(date);
        const open = date >= habit.firstOpen && date <= habit.lastOpen;
        const isSaving = saving.has(`${habit.id} ${date}`);
        // Done days next to each other join into one bar.
        const joinsLeft = done && checked.has(days[i - 1]?.date);
        const joinsRight = done && checked.has(days[i + 1]?.date);

        let look = 'bg-line/50 text-muted';
        if (done) look = 'habit-fill';
        else if (open && date === today) look = 'border-2 border-today hover:bg-today/25';
        else if (open) look = 'border border-edge text-muted hover:bg-line';

        return (
          <td key={date} className={`h-13 p-0 md:h-14 ${band(week)}`}>
            <button
              type="button"
              // Older versions accepted checks on future days, so those can still be removed.
              disabled={!open && !(done && date > today)}
              aria-pressed={done}
              aria-busy={isSaving}
              aria-label={`${habit.name} on ${date}`}
              onClick={() => onCheck(habit, date, !done)}
              className={`flex h-11 touch-manipulation items-center justify-center text-sm font-semibold md:h-9 ${look} ${
                joinsLeft ? '' : 'ml-0.5 rounded-l-control'
              } ${joinsRight ? '' : 'mr-0.5 rounded-r-control'} ${isSaving ? 'habit-saving' : ''}`}
              style={{ width: `calc(100% - ${(!joinsLeft + !joinsRight) * 2}px)` }}
            >
              <span className="md:hidden">{dayNumber(date)}</span>
              {done && <Icon name="check" className="size-4 max-md:hidden" strokeWidth={3} />}
            </button>
          </td>
        );
      })}
    </tr>
  );
}
