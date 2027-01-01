export function StatusScreen({ error, onRetry }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p role="status" className="text-muted">
        {error || 'Loading…'}
      </p>
      {error && (
        <button type="button" onClick={onRetry} className="btn btn-primary">
          Try again
        </button>
      )}
    </main>
  );
}
