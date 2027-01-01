import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveDbPath() {
  // Tests run against a throwaway in-memory database instead of the real data file.
  if (process.env.NODE_ENV === 'test') return ':memory:';

  const dataDir = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, 'habit-tracker.sqlite');
}

const dbPath = resolveDbPath();
console.log(`Using SQLite database at ${dbPath}`);
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS habits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    position REAL NOT NULL,
    created_date TEXT NOT NULL,
    archived_date TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS habit_goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    month TEXT NOT NULL,
    goal INTEGER NOT NULL,
    full_month INTEGER NOT NULL DEFAULT 0,
    UNIQUE(habit_id, month)
  );

  CREATE TABLE IF NOT EXISTS checks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    UNIQUE(habit_id, date)
  );

  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    month TEXT NOT NULL,
    content TEXT NOT NULL,
    pinned INTEGER NOT NULL DEFAULT 0,
    position REAL NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    sid TEXT PRIMARY KEY,
    session TEXT NOT NULL,
    expires INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_habit_goals_habit_month ON habit_goals(habit_id, month);
  CREATE INDEX IF NOT EXISTS idx_checks_habit_date ON checks(habit_id, date);
  CREATE INDEX IF NOT EXISTS idx_notes_month ON notes(month);
`);

// Databases created before Full Month existed lack the column; add it with the feature off.
const goalColumns = db
  .prepare('PRAGMA table_info(habit_goals)')
  .all()
  .map((c) => c.name);
if (!goalColumns.includes('full_month')) {
  db.exec('ALTER TABLE habit_goals ADD COLUMN full_month INTEGER NOT NULL DEFAULT 0');
}
