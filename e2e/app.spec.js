import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const PHONE = { width: 390, height: 844 };
const LAPTOP = { width: 1366, height: 768 };
// In the future, or the browser would drop the login cookie as expired.
const TODAY = '2030-10-15';
const day = (n) => `2030-10-${String(n).padStart(2, '0')}`;

// Habits with their done days in October, in the format of an old export.
const HABITS = [
  ['Morning walk', 20, [1, 2, 3, 5, 6, 7, 8, 10, 12, 13, 14]],
  ['Read 20 pages before bed', 24, [1, 2, 4, 9, 12]],
  ['Meditate', 31, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], 1],
  ['Practise the guitar, scales and one song', 8, [2, 5, 7, 8, 9, 10, 12, 14]],
  ['No sugar', 15, []],
];
const snapshot = (habits = HABITS, notes = ['Dentist on the 21st', 'New shoes helped the walks']) => ({
  version: 1,
  habits: habits.map(([name], i) => ({
    id: i + 1,
    name,
    color: `hsl(${Math.round((i * 137.508) % 360)}, 42%, 48%)`,
    position: i + 1,
    created_date: day(1),
    archived_date: null,
    created_at: 0,
  })),
  habitGoals: habits.map(([, goal, , full_month], i) => ({
    id: i + 1,
    habit_id: i + 1,
    month: '2030-10',
    goal,
    full_month,
  })),
  checks: habits.flatMap(([, , days], i) =>
    days.map((d) => ({ id: i * 100 + d, habit_id: i + 1, date: day(d) }))
  ),
  notes: notes.map((content, i) => ({
    id: i + 1,
    month: '2030-10',
    content,
    pinned: i ? 0 : 1,
    position: i,
    created_at: 0,
  })),
});

let cookies;
test.beforeEach(async ({ context, request }) => {
  await request.post(`/test/clock/${TODAY}T12:00:00+05:30`);
  if (cookies) await context.addCookies(cookies);
  else {
    await context.request.post('/api/auth/login', { data: { username: 'romit', password: 'secret' } });
    cookies = await context.cookies();
  }
  await context.request.post('/api/import', { data: snapshot() });
});

async function open(page, size) {
  await page.setViewportSize(size);
  await page.goto('/');
}
const savedDays = async (page, habit = 0) =>
  (await (await page.request.get('/api/month')).json()).habits[habit].checkedDates;
const todayButton = (page, name) => page.getByRole('main').getByRole('button', { name }).first();

test('a tap on a device with old data keeps the check', async ({ page, context }) => {
  await open(page, PHONE);
  const old = await context.newPage();
  await open(old, PHONE);
  await todayButton(page, 'Morning walk').click();
  await expect(todayButton(page, 'Morning walk')).toHaveAttribute('aria-pressed', 'true');

  await expect(todayButton(old, 'Morning walk')).toHaveAttribute('aria-pressed', 'false');
  await todayButton(old, 'Morning walk').click();
  await expect(todayButton(old, 'Morning walk')).toHaveAttribute('aria-pressed', 'true');
  expect(await savedDays(page)).toContain(TODAY);
});

test('a check shows only after the server saved it', async ({ page, context }) => {
  await open(page, PHONE);
  const button = todayButton(page, 'Morning walk');
  await expect(button).toHaveAttribute('aria-pressed', 'false');

  let answer;
  await page.route('**/checks/**', (route) => (answer = () => route.continue()));
  await button.click();
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  answer();
  await expect(button).toHaveAttribute('aria-pressed', 'true');

  await page.unroute('**/checks/**');
  await context.setOffline(true);
  await button.click();
  await expect(page.getByRole('alert')).toContainText('Not saved. No connection to the server.');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(button).toHaveAttribute('aria-busy', 'false');
  await context.setOffline(false);
  expect(await savedDays(page)).toContain(TODAY);
});

test('the open app moves to the new day and the new month', async ({ page, request }) => {
  await page.clock.install();
  await request.post('/test/clock/2030-10-31T23:59:00+05:30');
  await open(page, PHONE);
  await expect(page.getByText('Thursday 31 October')).toBeVisible();

  await request.post('/test/clock/2030-11-01T00:00:10+05:30');
  await page.clock.runFor(61_000);
  await expect(page.getByText('Friday 1 November')).toBeVisible();
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'November 2030' })).toBeVisible();
});

test('future days are locked', async ({ page }) => {
  await open(page, LAPTOP);
  await expect(page.getByRole('button', { name: `Meditate on ${TODAY}` })).toBeEnabled();
  await expect(page.getByRole('button', { name: `Meditate on ${day(16)}` })).toBeDisabled();
});

test('a failed first request gives a way to try again', async ({ page }) => {
  for (const path of ['**/api/auth/me', '**/api/month']) {
    await page.route(path, (route) => route.abort());
    await open(page, PHONE);
    await expect(page.getByText('No connection to the server.')).toBeVisible();
    await page.unroute(path);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(todayButton(page, 'Morning walk')).toBeVisible();
  }
});

test('Escape closes each dialog and gives the focus back', async ({ page }) => {
  await open(page, LAPTOP);
  const edit = page.getByRole('button', { name: 'Edit No sugar' });
  await edit.click();
  await expect(page.getByLabel('Name')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(edit).toBeFocused();

  await edit.click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { name: 'Delete habit?' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(edit).toBeVisible();
});

test('habits and notes: create, edit, order, and keep a draft that is not saved', async ({
  page,
  context,
}) => {
  await open(page, LAPTOP);
  await page.getByRole('button', { name: '+ New Habit' }).click();
  await page.getByLabel('Name').fill('Stretch');
  await page.getByLabel('Full Month').check();
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('row', { name: 'Stretch' })).toContainText('0 of 17 · Full Month · On track');

  const handle = (name) => page.getByRole('row', { name }).getByRole('button', { name: 'Drag to reorder' });
  await handle('Stretch').hover();
  await page.mouse.down();
  await handle('Morning walk').hover();
  await handle('Morning walk').hover();
  await page.mouse.up();
  await expect(page.getByRole('row').nth(1)).toContainText('Stretch');
  await page.reload();
  await expect(page.getByRole('row').nth(1)).toContainText('Stretch');

  const note = page.getByPlaceholder('Add a note for this month…');
  await context.setOffline(true);
  await note.fill('Remember this');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Not saved.');
  await expect(note).toHaveValue('Remember this');
  await context.setOffline(false);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Remember this' })).toBeVisible();
  await expect(note).toHaveValue('');
});

test('export, then import the file again', async ({ page }) => {
  await open(page, LAPTOP);
  await page.getByRole('button', { name: 'Menu' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  expect((await download).suggestedFilename()).toBe(`habit-tracker-export-${TODAY}.json`);
  const file = await (await download).path();

  await page.request.post('/api/import', { data: snapshot([['Other', 5, []]]) });
  await page.getByRole('button', { name: 'Menu' }).click();
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'export.json', mimeType: 'application/json', buffer: readFileSync(file) });
  await page.getByRole('button', { name: 'Replace everything' }).click();
  await expect(page.getByRole('row', { name: 'Morning walk' })).toContainText('11 of 20');
});

for (const theme of ['light', 'dark']) {
  test(`screens in ${theme}`, async ({ page, context }) => {
    await page.emulateMedia({ colorScheme: theme });
    const shot = (name) => expect(page).toHaveScreenshot(`${name}-${theme}.png`);

    await open(page, PHONE);
    await expect(todayButton(page, 'Morning walk')).toBeVisible();
    await shot('phone-today');
    await page.getByRole('button', { name: 'Month', exact: true }).click();
    await shot('phone-month');

    await open(page, LAPTOP);
    await expect(page.getByRole('row', { name: 'Morning walk' })).toBeVisible();
    await shot('laptop-month');
    await page.getByRole('button', { name: 'Edit No sugar' }).click();
    await shot('laptop-dialog');

    await context.clearCookies();
    await open(page, PHONE);
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await shot('phone-login');
  });
}
