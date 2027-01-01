import { test, beforeAll, afterAll, beforeEach, vi } from 'vite-plus/test';
import assert from 'node:assert/strict';
import { startServer, resetData, db } from './helpers.js';

let client;
beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  setToday('2026-10-15');
  client = await startServer();
  await client.login();
});
afterAll(() => client.close());
beforeEach(() => {
  setToday('2026-10-15');
  resetData();
});

const setToday = (date) => vi.setSystemTime(new Date(`${date}T12:00:00+05:30`));

function insertHabit({
  created = '2026-08-01',
  archived = null,
  goal = 20,
  fullMonth = 0,
  name = 'Read',
} = {}) {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO habits (name, color, position, created_date, archived_date, created_at)
       VALUES (?, 'hsl(0, 42%, 48%)', (SELECT COUNT(*) + 1 FROM habits), ?, ?, 0)`
    )
    .run(name, created, archived);
  db.prepare('INSERT INTO habit_goals (habit_id, month, goal, full_month) VALUES (?, ?, ?, ?)').run(
    lastInsertRowid,
    created.slice(0, 7),
    goal,
    fullMonth
  );
  return Number(lastInsertRowid);
}

const habitsIn = async (month) => (await client.get(`/month?month=${month}`)).body.habits;
const habitIn = async (month, id) => (await habitsIn(month)).find((h) => h.id === id);
const setCheck = (id, date, done = true) => client.put(`/habits/${id}/checks/${date}`, { done });
async function checkDays(id, month, from, to) {
  for (let day = from; day <= to; day++) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    assert.equal((await setCheck(id, date)).status, 200, date);
  }
}

test('the day changes at midnight in India', async () => {
  vi.setSystemTime(new Date('2026-10-31T18:29:59Z'));
  let { body } = await client.get('/month');
  assert.deepEqual([body.today, body.month], ['2026-10-31', '2026-10']);

  vi.setSystemTime(new Date('2026-10-31T18:30:00Z'));
  ({ body } = await client.get('/month'));
  assert.deepEqual([body.today, body.month], ['2026-11-01', '2026-11']);
});

test('a check from a device with old data does not remove the check', async () => {
  const id = insertHabit();
  await setCheck(id, '2026-10-15');
  const res = await setCheck(id, '2026-10-15');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.checkedDates, ['2026-10-15']);
  assert.equal(res.body.achieved, 1);

  assert.deepEqual((await setCheck(id, '2026-10-15', false)).body.checkedDates, []);
  assert.deepEqual((await setCheck(id, '2026-10-15', false)).body.checkedDates, []);
});

test('future days are locked, but an old check on one can be removed and never counts', async () => {
  const id = insertHabit();
  assert.equal((await setCheck(id, '2026-10-16')).status, 403);
  assert.equal((await setCheck(id, '2026-11-01')).status, 403);

  db.prepare("INSERT INTO checks (habit_id, date) VALUES (?, '2026-10-20')").run(id);
  assert.equal((await habitIn('2026-10', id)).achieved, 0);
  assert.deepEqual((await setCheck(id, '2026-10-20', false)).body.checkedDates, []);
});

test('checks reject impossible dates, unknown habits and a missing state', async () => {
  const id = insertHabit();
  for (const date of ['2026-9-1', '2026-02-30', '2026-13-01']) {
    assert.equal((await setCheck(id, date)).status, 400, date);
  }
  assert.equal((await client.put(`/habits/${id}/checks/2026-10-01`, {})).status, 400);
  assert.equal((await setCheck(999999, '2026-10-01')).status, 404);
  assert.equal((await client.get('/month?month=2026-1')).status, 400);
});

test('pace compares the count with the finished days of the month', async () => {
  const pace = async (id, month = '2026-10') => (await habitIn(month, id)).pace;
  const id = insertHabit({ goal: 20 });

  setToday('2026-10-01');
  assert.deepEqual(await pace(id), { state: 'onTrack' });
  // 14 of 31 days are finished on the 15th, which calls for 9 of 20.
  setToday('2026-10-15');
  assert.deepEqual(await pace(id), { state: 'behind', by: 9 });
  await checkDays(id, '2026-10', 1, 9);
  assert.deepEqual(await pace(id), { state: 'onTrack' });
  assert.deepEqual(await pace(id, '2026-09'), { state: 'missed', by: 20 });
  assert.equal(await pace(id, '2026-11'), null);

  const fresh = insertHabit({ created: '2026-10-15', goal: 20 });
  assert.deepEqual(await pace(fresh), { state: 'onTrack' });

  // All 14 finished days are done. Today is still open, so nothing is late.
  const daily = insertHabit({ goal: 31 });
  await checkDays(daily, '2026-10', 1, 14);
  assert.deepEqual(await pace(daily), { state: 'onTrack' });

  const small = insertHabit({ goal: 1 });
  await setCheck(small, '2026-10-02');
  assert.deepEqual(await pace(small), { state: 'met' });
});

test('creating validates input, and keeps colors distinct after a deletion', async () => {
  for (const body of [
    { name: ' ', goal: 5 },
    { name: 'x', goal: 0 },
    { name: 'x', goal: 2.5 },
    { name: 'x' },
  ]) {
    assert.equal((await client.post('/habits', body)).status, 400, JSON.stringify(body));
  }
  assert.equal((await client.post('/habits', { name: 'x', goal: 5, fullMonth: 'yes' })).status, 400);

  const ids = [];
  for (const name of ['A', 'B', 'C']) ids.push((await client.post('/habits', { name, goal: 5 })).body.id);
  await setCheck(ids[1], '2026-10-15');
  await client.delete(`/habits/${ids[1]}`);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM checks').get().n, 0);
  await client.post('/habits', { name: ' D ', goal: 5 });

  const habits = await habitsIn('2026-10');
  assert.deepEqual(
    habits.map((h) => h.name),
    ['A', 'C', 'D']
  );
  assert.equal(new Set(habits.map((h) => h.color)).size, 3);
});

test('goals and Full Month carry forward, and edits do not rewrite other started months', async () => {
  const id = insertHabit({ goal: 20 });
  const edit = (body) => client.patch(`/habits/${id}`, body);
  const goals = async () => {
    const months = [];
    for (const month of ['2026-08', '2026-09', '2026-10', '2026-11']) months.push(await habitIn(month, id));
    return months.map((h) => [h.goal, h.fullMonth]);
  };
  await goals();

  await edit({ goal: 5, month: '2026-08' });
  await edit({ goal: 15, month: '2026-10' });
  assert.deepEqual(await goals(), [
    [5, false],
    [20, false],
    [15, false],
    [15, false],
  ]);

  await edit({ fullMonth: true, month: '2026-10' });
  assert.deepEqual(await goals(), [
    [5, false],
    [20, false],
    [31, true],
    [30, true],
  ]);
  await edit({ fullMonth: false, month: '2026-10' });
  assert.deepEqual((await goals())[2], [15, false]);
});

test('editing validates everything before it changes anything', async () => {
  const id = insertHabit({ goal: 8 });
  const bad = [
    { name: 'New', goal: -1, month: '2026-10' },
    { name: 'New', goal: 5, month: 'x' },
    { name: 'New', fullMonth: true },
    { name: ' ' },
  ];
  for (const body of bad) {
    assert.equal((await client.patch(`/habits/${id}`, body)).status, 400, JSON.stringify(body));
  }
  const habit = await habitIn('2026-10', id);
  assert.deepEqual([habit.name, habit.goal], ['Read', 8]);
});

test('a Full Month created mid-month needs each day from its creation', async () => {
  const id = insertHabit({ created: '2026-09-10', fullMonth: 1 });
  db.prepare("INSERT INTO checks (habit_id, date) VALUES (?, '2026-09-05')").run(id);
  assert.equal((await setCheck(id, '2026-09-09')).status, 403);

  await checkDays(id, '2026-09', 10, 29);
  let habit = await habitIn('2026-09', id);
  assert.deepEqual([habit.goal, habit.achieved, habit.pace.state], [21, 20, 'missed']);
  await checkDays(id, '2026-09', 30, 30);
  habit = await habitIn('2026-09', id);
  assert.deepEqual([habit.achieved, habit.pace.state], [21, 'met']);
});

test('archiving prorates the goal, keeps history and hides later months', async () => {
  const id = insertHabit({ goal: 20 });
  const daily = insertHabit({ fullMonth: 1 });
  await setCheck(id, '2026-10-02');
  assert.equal((await client.post(`/habits/${id}/archive`)).status, 200);
  assert.equal((await client.post(`/habits/${id}/archive`)).status, 400);
  await client.post(`/habits/${daily}/archive`);

  setToday('2026-10-20');
  const habit = await habitIn('2026-10', id);
  assert.deepEqual(
    [habit.goal, habit.achieved, habit.lastOpen],
    [Math.round((20 * 15) / 31), 1, '2026-10-15']
  );
  assert.equal((await habitIn('2026-10', daily)).goal, 15);
  assert.equal(await habitIn('2026-11', id), undefined);
  assert.equal((await setCheck(id, '2026-10-16')).status, 403);
  assert.equal((await setCheck(id, '2026-10-15')).status, 200);
  assert.equal((await setCheck(id, '2026-07-31')).status, 403);
});

test('reordering from a past month leaves hidden and archived habits in place', async () => {
  const a = insertHabit({ name: 'A' });
  const archived = insertHabit({ name: 'Archived', archived: '2026-10-01' });
  const b = insertHabit({ name: 'B' });
  const fresh = insertHabit({ name: 'Fresh', created: '2026-10-03' });
  const order = (orderedIds) => client.patch('/habits/reorder/all', { orderedIds });

  for (const ids of [[a, a], [a, 999999], [a, archived], [], 'nope']) {
    assert.equal((await order(ids)).status, 400, JSON.stringify(ids));
  }
  assert.equal((await order([b, a])).status, 200);
  assert.deepEqual(
    (await habitsIn('2026-10')).map((h) => h.id),
    [b, archived, a, fresh]
  );
});
