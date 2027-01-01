import { useCallback, useEffect, useState } from 'react';
import { Login } from './pages/Login.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { StatusScreen } from './components/StatusScreen.jsx';
import { api, setUnauthorizedHandler } from './api.js';

export default function App() {
  const [session, setSession] = useState('loading');
  const [error, setError] = useState('');

  const connect = useCallback(async () => {
    setError('');
    try {
      const { authenticated } = await api.me();
      setSession(authenticated ? 'in' : 'out');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setSession('out'));
    connect();
  }, [connect]);

  if (session === 'loading') return <StatusScreen error={error} onRetry={connect} />;
  return session === 'in' ? (
    <Dashboard onLoggedOut={() => setSession('out')} />
  ) : (
    <Login onLoggedIn={() => setSession('in')} />
  );
}
