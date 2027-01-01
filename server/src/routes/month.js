import { Router } from 'express';
import { db } from '../db.js';
import { todayIST, currentMonthIST, isValidMonth } from '../dateUtils.js';
import { getHabitsForMonth } from '../services/habits.js';

export const monthRouter = Router();

const selectNotesForMonth = db.prepare(`
  SELECT id, content, pinned FROM notes WHERE month = ? ORDER BY pinned DESC, position DESC
`);

// Everything one screen needs, read together. Without a month it follows the current one.
monthRouter.get('/', (req, res) => {
  const { month = currentMonthIST() } = req.query;
  if (!isValidMonth(month)) {
    return res.status(400).json({ error: 'month must be in YYYY-MM format.' });
  }
  res.json({
    today: todayIST(),
    month,
    habits: getHabitsForMonth(month),
    notes: selectNotesForMonth.all(month).map((n) => ({ ...n, pinned: Boolean(n.pinned) })),
  });
});
