const BASE = '/api';

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

let unauthorizedHandler = null;

// Lets the auth layer drop back to the login screen when the session expires mid-use.
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

async function toApiError(res) {
  let message = `Request failed (${res.status})`;
  try {
    const data = await res.json();
    if (data?.error) message = data.error;
  } catch {
    // ignore non-JSON error bodies
  }
  return new ApiError(message, res.status);
}

async function send(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
      // Without a limit, a dead connection never fails and the screen waits for ever.
      signal: AbortSignal.timeout(15_000),
      ...options,
    });
  } catch {
    throw new ApiError('No connection to the server.');
  }

  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) unauthorizedHandler?.();
    throw await toApiError(res);
  }
  return res;
}

async function request(path, options = {}) {
  const res = await send(path, options);
  return res.json();
}

export const api = {
  login: (username, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),

  // Without a month, the server answers with the current one.
  getMonth: (month) => request(month ? `/month?month=${month}` : '/month'),

  createHabit: (name, goal, fullMonth) =>
    request('/habits', { method: 'POST', body: JSON.stringify({ name, goal, fullMonth }) }),
  updateHabit: (id, patch) => request(`/habits/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  archiveHabit: (id) => request(`/habits/${id}/archive`, { method: 'POST' }),
  deleteHabit: (id) => request(`/habits/${id}`, { method: 'DELETE' }),
  reorderHabits: (orderedIds) =>
    request('/habits/reorder/all', { method: 'PATCH', body: JSON.stringify({ orderedIds }) }),
  setCheck: (habitId, date, done) =>
    request(`/habits/${habitId}/checks/${date}`, { method: 'PUT', body: JSON.stringify({ done }) }),

  createNote: (month, content) =>
    request('/notes', { method: 'POST', body: JSON.stringify({ month, content }) }),
  updateNote: (id, content) =>
    request(`/notes/${id}`, { method: 'PATCH', body: JSON.stringify({ content }) }),
  deleteNote: (id) => request(`/notes/${id}`, { method: 'DELETE' }),
  pinNote: (id, pinned) => request(`/notes/${id}/pin`, { method: 'PATCH', body: JSON.stringify({ pinned }) }),
  reorderNotes: (month, pinned, orderedIds) =>
    request('/notes/reorder/group', {
      method: 'PATCH',
      body: JSON.stringify({ month, pinned, orderedIds }),
    }),

  // Returns the raw response so the caller can save the body as a file.
  exportData: () => send('/export'),
  importData: (snapshot) => request('/import', { method: 'POST', body: JSON.stringify(snapshot) }),
};
