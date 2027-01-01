import { useState } from 'react';
import { Logo } from '../components/Icon.jsx';
import { ThemePicker } from '../components/Menu.jsx';
import { api } from '../api.js';

export function Login({ onLoggedIn }) {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const { username, password } = Object.fromEntries(new FormData(e.currentTarget));
    setError('');
    setSubmitting(true);
    try {
      await api.login(username, password);
      onLoggedIn();
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-shell p-4">
      <h1 className="mb-6 flex items-center gap-3 text-3xl font-bold text-shell-ink">
        <Logo className="size-10" />
        Habit Tracker
      </h1>
      <div className="flex w-full max-w-sm flex-col gap-5 rounded-surface bg-surface p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="text-sm font-semibold">
            Username
            <input name="username" autoFocus autoComplete="username" className="field mt-1 font-normal" />
          </label>
          <label className="text-sm font-semibold">
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              className="field mt-1 font-normal"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary min-h-12 text-base md:min-h-11"
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <ThemePicker />
      </div>
    </main>
  );
}
