import { test, beforeEach, afterEach, vi } from 'vite-plus/test';
import assert from 'node:assert/strict';
import { startServer, resetData } from './helpers.js';

let client;
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-15T12:00:00+05:30') });
  resetData();
  client = await startServer();
  await client.login();
});
afterEach(() => client.close());

const DAY = 24 * 60 * 60 * 1000;
const isSignedIn = async () => (await client.get('/auth/me')).body.authenticated;

test('data needs a login, and logout ends it', async () => {
  await client.post('/auth/logout');
  assert.equal(await isSignedIn(), false);
  for (const path of ['/month', '/export']) assert.equal((await client.get(path)).status, 401, path);

  assert.equal((await client.login('tester', 'wrong')).status, 401);
  assert.equal((await client.login('someone', 'correct-password')).status, 401);
  assert.equal((await client.login('tester', null)).status, 400);
  await client.login();
  assert.equal((await client.get('/month')).status, 200);
});

test('each visit starts the 30 days of the login again', async () => {
  for (let visit = 0; visit < 3; visit++) {
    vi.setSystemTime(Date.now() + 29 * DAY);
    const { setCookie, status } = await client.get('/month');
    assert.equal(status, 200);
    const expires = Date.parse(setCookie.match(/Expires=([^;]+)/)[1]);
    assert.ok(expires - Date.now() > 29.9 * DAY);
  }
  vi.setSystemTime(Date.now() + 31 * DAY);
  assert.equal(await isSignedIn(), false);
});

// The format that version 1 exported before Full Month existed, with a check on a future day.
const oldExport = () => ({
  version: 1,
  exportedAt: '2026-10-14T10:00:00.000Z',
  habits: [
    {
      id: 4,
      name: 'Read',
      color: 'hsl(0, 42%, 48%)',
      position: 1,
      created_date: '2026-09-02',
      archived_date: null,
      created_at: 1,
    },
  ],
  habitGoals: [{ id: 9, habit_id: 4, month: '2026-09', goal: 12 }],
  checks: [
    { id: 1, habit_id: 4, date: '2026-10-14' },
    { id: 2, habit_id: 4, date: '2026-10-30' },
  ],
  notes: [{ id: 3, month: '2026-10', content: 'hello', pinned: 1, position: 1, created_at: 1 }],
});

test('an old export imports, replaces all data and exports again without loss', async () => {
  await client.post('/habits', { name: 'Other', goal: 3 });
  assert.equal((await client.post('/import', oldExport())).status, 200);

  const { habits, notes } = (await client.get('/month')).body;
  assert.equal(habits.length, 1);
  assert.deepEqual([habits[0].goal, habits[0].fullMonth, habits[0].achieved], [12, false, 1]);
  assert.deepEqual(notes, [{ id: 3, content: 'hello', pinned: true }]);

  await client.patch('/habits/4', { fullMonth: true, month: '2026-10' });
  const exported = (await client.get('/export')).body;
  const before = (await client.get('/month')).body;
  resetData();
  assert.equal((await client.post('/import', exported)).status, 200);
  assert.deepEqual((await client.get('/month')).body, before);
});

test('a bad import changes nothing', async () => {
  await client.post('/import', oldExport());
  const before = (await client.get('/month')).body;
  const orphan = { id: 99, habit_id: 424242, date: '2026-10-01' };
  for (const bad of [{ habits: [] }, { ...oldExport(), version: 99 }, { ...oldExport(), checks: [orphan] }]) {
    assert.equal((await client.post('/import', bad)).status, 400);
  }
  assert.deepEqual((await client.get('/month')).body, before);
});

test('notes stay in their month, and pinned notes come first in their own order', async () => {
  const add = async (content, month = '2026-10') => (await client.post('/notes', { month, content })).body.id;
  const order = async () => (await client.get('/month')).body.notes.map((n) => n.id);
  const reorder = (orderedIds) =>
    client.patch('/notes/reorder/group', { month: '2026-10', pinned: false, orderedIds });
  const [a, b, c] = [await add('a'), await add('b'), await add('c')];
  await add('elsewhere', '2026-11');
  assert.deepEqual(await order(), [c, b, a]);

  assert.equal((await reorder([a, b])).status, 400);
  assert.equal((await reorder([b, a, c])).status, 200);
  await client.patch(`/notes/${c}/pin`, { pinned: true });
  assert.deepEqual(await order(), [c, b, a]);

  await client.delete(`/notes/${b}`);
  await client.patch(`/notes/${a}`, { content: ' final ' });
  assert.deepEqual(
    (await client.get('/month')).body.notes.map((n) => n.content),
    ['c', 'final']
  );
  assert.equal((await client.post('/notes', { month: '2026-10', content: ' ' })).status, 400);
});
