// Shapes adapted from Lucide (ISC License) https://lucide.dev
const PATHS = {
  check: <path d="m5 13 4 4L19 7" />,
  left: <path d="m15 18-6-6 6-6" />,
  right: <path d="m9 18 6-6-6-6" />,
  close: <path d="M18 6 6 18M6 6l12 12" />,
  edit: <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />,
  trash: (
    <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6" />
  ),
  pin: <path d="M12 17v5M8 3h8l-1 6 3 4H6l3-4-1-6Z" />,
  today: <path d="M4 5h16v16H4zM4 10h16M8 3v4M16 3v4m-7 9 2 2 4-4" />,
  month: <path d="M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9.5 10v11M14.5 10v11M4 15.5h16" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  grip: <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />,
};

export function Icon({ name, className = 'size-5', filled = false, strokeWidth = 2 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={name === 'grip' ? 3 : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

export function Logo({ className = 'size-7' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="var(--color-today)" />
      <path
        d="m6.5 12.5 3.5 3.5L18 8"
        fill="none"
        stroke="var(--color-today-ink)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
