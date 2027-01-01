import { db } from '../db.js';
import { daysInMonth, dateMonth, dayOfMonth, currentMonthIST, todayIST } from '../dateUtils.js';

export const selectHabitById = db.prepare('SELECT * FROM habits WHERE id = ?');

const selectVisibleHabits = db.prepare(`
  SELECT * FROM habits
  WHERE substr(created_date, 1, 7) <= ?
    AND (archived_date IS NULL OR substr(archived_date, 1, 7) >= ?)
  ORDER BY position ASC, id ASC
`);

const selectGoalRow = db.prepare('SELECT * FROM habit_goals WHERE habit_id = ? AND month = ?');
const selectLatestPriorGoal = db.prepare(`
  SELECT * FROM habit_goals WHERE habit_id = ? AND month < ? ORDER BY month DESC LIMIT 1
`);
const insertGoalRow = db.prepare(
  'INSERT INTO habit_goals (habit_id, month, goal, full_month) VALUES (?, ?, ?, ?)'
);
const updateGoalRow = db.prepare('UPDATE habit_goals SET goal = ? WHERE habit_id = ? AND month = ?');
const updateFullMonthRow = db.prepare(
  'UPDATE habit_goals SET full_month = ? WHERE habit_id = ? AND month = ?'
);

const selectCheckedDates = db.prepare(`
  SELECT date FROM checks WHERE habit_id = ? AND substr(date, 1, 7) = ? ORDER BY date ASC
`);

// A month's target is its numeric goal plus whether it is a Full Month. Both are
// stored per month and carry forward from the latest earlier month, like goals.
function resolveTargetForMonth(habitId, month, fallback = { goal: 0, fullMonth: false }) {
  const row = selectGoalRow.get(habitId, month) ?? selectLatestPriorGoal.get(habitId, month);
  const target = row ? { goal: row.goal, fullMonth: Boolean(row.full_month) } : fallback;
  return { ...target, stored: row?.month === month };
}

function materializeTargetForMonth(habitId, month, fallback) {
  const target = resolveTargetForMonth(habitId, month, fallback);
  if (!target.stored) insertGoalRow.run(habitId, month, target.goal, target.fullMonth ? 1 : 0);
  return target;
}

// Months that have started get their inherited target saved, so later edits to an
// earlier month don't rewrite them. Future months only preview the inherited target,
// so they keep following changes until they actually begin.
function targetForViewedMonth(habitId, month) {
  return month > currentMonthIST()
    ? resolveTargetForMonth(habitId, month)
    : materializeTargetForMonth(habitId, month);
}

// The days of a month the habit existed on: from its creation day when it was created
// that month, through its archive day when it was archived that month.
function activeDays(habit, month) {
  const { created_date: created, archived_date: archived } = habit;
  return {
    first: dateMonth(created) === month ? created : `${month}-01`,
    last: archived && dateMonth(archived) === month ? archived : `${month}-${daysInMonth(month)}`,
  };
}

// A normal habit may backfill its whole creation month. A Full Month habit counts from
// its creation day, so the days before it are locked.
function openDays(habit, month, fullMonth) {
  const active = activeDays(habit, month);
  const today = todayIST();
  return {
    firstOpen: fullMonth ? active.first : `${month}-01`,
    lastOpen: active.last < today ? active.last : today,
  };
}

const daysBetween = (first, last) => dayOfMonth(last) - dayOfMonth(first) + 1;

// Compares the count with the share of the goal that the finished days call for. Today
// is not finished, so an unchecked today never makes a habit look late.
function paceFor(habit, month, goal, achieved) {
  const today = todayIST();
  const { first, last } = activeDays(habit, month);
  if (month > dateMonth(today)) return null;
  if (achieved >= goal) return { state: 'met' };
  if (last < today) return { state: 'missed', by: goal - achieved };

  const total = daysBetween(first, last);
  const finished = today > first ? daysBetween(first, today) - 1 : 0;
  const expected = Math.min(finished, Math.floor((goal * finished) / total));
  return achieved < expected ? { state: 'behind', by: expected - achieved } : { state: 'onTrack' };
}

export function getHabitForMonth(habit, month) {
  const { goal: storedGoal, fullMonth } = targetForViewedMonth(habit.id, month);
  const checkedDates = selectCheckedDates.all(habit.id, month).map((r) => r.date);
  const { firstOpen, lastOpen } = openDays(habit, month, fullMonth);
  const { first, last } = activeDays(habit, month);

  let goal = storedGoal;
  if (fullMonth) goal = daysBetween(first, last);
  else if (habit.archived_date && dateMonth(habit.archived_date) === month) {
    goal = Math.round(storedGoal * (dayOfMonth(last) / daysInMonth(month)));
  }
  const achieved = checkedDates.filter((d) => d >= firstOpen && d <= lastOpen).length;

  return {
    id: habit.id,
    name: habit.name,
    color: habit.color,
    archivedDate: habit.archived_date,
    goal,
    storedGoal,
    fullMonth,
    achieved,
    checkedDates,
    firstOpen,
    lastOpen,
    pace: paceFor(habit, month, goal, achieved),
  };
}

export function getHabitsForMonth(month) {
  return selectVisibleHabits.all(month, month).map((habit) => getHabitForMonth(habit, month));
}

// Sets the numeric goal and/or the Full Month flag for a month; undefined leaves a field as is.
export function setTargetForMonth(habitId, month, { goal, fullMonth }) {
  materializeTargetForMonth(habitId, month, { goal: goal ?? 0, fullMonth: fullMonth ?? false });
  if (goal !== undefined) updateGoalRow.run(goal, habitId, month);
  if (fullMonth !== undefined) updateFullMonthRow.run(fullMonth ? 1 : 0, habitId, month);
}

// A check on a future day can still be removed: older versions accepted them.
export function canSetCheck(habit, date, done) {
  const month = dateMonth(date);
  if (month < dateMonth(habit.created_date)) return false;
  if (habit.archived_date && date > habit.archived_date) return false;
  if (!done && date > todayIST()) return true;
  const { firstOpen, lastOpen } = openDays(habit, month, resolveTargetForMonth(habit.id, month).fullMonth);
  return date >= firstOpen && date <= lastOpen;
}
