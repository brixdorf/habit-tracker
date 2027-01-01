import express from 'express';
import session from 'express-session';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { db } from './db.js';
import { SqliteSessionStore } from './lib/sqliteSessionStore.js';
import { authRouter, requireAuth } from './routes/auth.js';
import { habitsRouter } from './routes/habits.js';
import { notesRouter } from './routes/notes.js';
import { importExportRouter } from './routes/importExport.js';
import { monthRouter } from './routes/month.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const isProduction = process.env.NODE_ENV === 'production';

  const app = express();
  app.set('trust proxy', 1);

  // Before the session, so files that a cache may store never carry a session cookie.
  const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });

  app.use(express.json({ limit: '10mb' }));

  app.use(
    session({
      name: 'habit_tracker.sid',
      secret: process.env.SESSION_SECRET ?? 'dev-secret-change-me',
      resave: false,
      saveUninitialized: false,
      // Every request starts the 30 days again.
      rolling: true,
      store: new SqliteSessionStore(db),
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProduction ? 'auto' : false,
        maxAge: 30 * 24 * 60 * 60 * 1000,
      },
    })
  );

  app.use('/api/auth', authRouter);
  app.use('/api/habits', requireAuth, habitsRouter);
  app.use('/api/notes', requireAuth, notesRouter);
  app.use('/api/month', requireAuth, monthRouter);
  app.use('/api', requireAuth, importExportRouter);

  return app;
}
