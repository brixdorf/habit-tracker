import bcrypt from 'bcryptjs';

// Must be set before any app module is imported, so the database opens in memory.
process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'test-secret';
process.env.AUTH_USERNAME = 'tester';
process.env.AUTH_PASSWORD_HASH = bcrypt.hashSync('correct-password', 4);

const { createApp } = await import('../src/app.js');
const { db } = await import('../src/db.js');

export { db };

export function resetData() {
  db.exec('DELETE FROM checks; DELETE FROM habit_goals; DELETE FROM notes; DELETE FROM habits;');
}

// Starts the app on a random port and returns a tiny fetch client that keeps the session cookie.
export async function startServer() {
  const server = await new Promise((resolve) => {
    const s = createApp().listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  let cookie = '';

  async function request(method, path, body) {
    const res = await fetch(base + path, {
      method,
      headers: { cookie, 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { status: res.status, setCookie, body: await res.json() };
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    patch: (path, body) => request('PATCH', path, body),
    delete: (path) => request('DELETE', path),
    login: (username = 'tester', password = 'correct-password') =>
      request('POST', '/auth/login', { username, password }),
    close: () => server.close(),
  };
}
