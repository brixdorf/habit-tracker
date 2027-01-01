const PACE = {
  met: { text: () => 'Goal met', color: 'text-good' },
  onTrack: { text: () => 'On track', color: '' },
  behind: { text: (by) => `${by} behind`, color: 'text-late' },
  missed: { text: (by) => `Missed by ${by}`, color: 'text-late' },
};

export function Progress({ habit }) {
  const { achieved, goal, fullMonth, pace } = habit;
  return (
    <span className="block text-sm text-muted">
      {achieved} of {goal}
      {fullMonth && ' · Full Month'}
      {pace && (
        <>
          {' · '}
          <span className={`font-semibold whitespace-nowrap ${PACE[pace.state].color}`}>
            {PACE[pace.state].text(pace.by)}
          </span>
        </>
      )}
    </span>
  );
}
