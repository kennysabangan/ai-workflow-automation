type P = { className?: string };
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

export const Icons = {
  qualify: (p: P) => (
    <svg {...base} {...p}>
      <path d="M12 3l2.2 4.8L19 10l-4.8 2.2L12 17l-2.2-4.8L5 10l4.8-2.2z" />
      <path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9z" />
    </svg>
  ),
  crm: (p: P) => (
    <svg {...base} {...p}>
      <ellipse cx="12" cy="5.5" rx="7.5" ry="2.5" />
      <path d="M4.5 5.5v6.5c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5V5.5" />
      <path d="M4.5 12v6.5c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5V12" />
    </svg>
  ),
  email: (p: P) => (
    <svg {...base} {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3.5 6.5L12 13l8.5-6.5" />
    </svg>
  ),
  slack: (p: P) => (
    <svg {...base} {...p}>
      <path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1121 12z" />
      <path d="M9 11h.01M12 11h.01M15 11h.01" />
    </svg>
  ),
  booking: (p: P) => (
    <svg {...base} {...p}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
      <path d="M9 15l2 2 4-4" />
    </svg>
  ),
  webhook: (p: P) => (
    <svg {...base} {...p}>
      <path d="M4 12h5l2-5 3 10 2-5h4" />
    </svg>
  ),
  sparkle: (p: P) => (
    <svg {...base} {...p}>
      <path d="M12 3l2.2 4.8L19 10l-4.8 2.2L12 17l-2.2-4.8L5 10l4.8-2.2z" />
    </svg>
  ),
  user: (p: P) => (
    <svg {...base} {...p}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0114 0" />
    </svg>
  ),
  pause: (p: P) => (
    <svg {...base} {...p}>
      <path d="M9 6v12M15 6v12" />
    </svg>
  ),
  code: (p: P) => (
    <svg {...base} {...p}>
      <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />
    </svg>
  ),
  check: (p: P) => (
    <svg {...base} {...p}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  arrow: (p: P) => (
    <svg {...base} {...p}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  refresh: (p: P) => (
    <svg {...base} {...p}>
      <path d="M20 11a8 8 0 00-14.3-4.9L4 8" />
      <path d="M4 3.5V8h4.5" />
      <path d="M4 13a8 8 0 0014.3 4.9L20 16" />
      <path d="M20 20.5V16h-4.5" />
    </svg>
  ),
  play: (p: P) => (
    <svg {...base} {...p}>
      <path d="M8 5.5v13l10.5-6.5z" />
    </svg>
  ),
  search: (p: P) => (
    <svg {...base} {...p}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  ),
  file: (p: P) => (
    <svg {...base} {...p}>
      <path d="M6 3.5h8l4.5 4.5v12.5H6z" />
      <path d="M14 3.5V8h4.5M9 12.5h6M9 16h6" />
    </svg>
  ),
  rules: (p: P) => (
    <svg {...base} {...p}>
      <path d="M4 6.5l1.5 1.5L8 5M4 13.5L5.5 15 8 12M11.5 7H20M11.5 14H20M4 20h16" />
    </svg>
  ),
  route: (p: P) => (
    <svg {...base} {...p}>
      <path d="M4 12h5l4-6h7M9 12l4 6h7" />
      <path d="M17.5 3.5L20 6l-2.5 2.5M17.5 15.5L20 18l-2.5 2.5" />
    </svg>
  ),
  card: (p: P) => (
    <svg {...base} {...p}>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3 10h18M7 14.5h3" />
    </svg>
  ),
  box: (p: P) => (
    <svg {...base} {...p}>
      <path d="M12 3.5l8 4.2v8.6l-8 4.2-8-4.2V7.7z" />
      <path d="M4 7.7l8 4.3 8-4.3M12 12v8.5" />
    </svg>
  ),
  close: (p: P) => (
    <svg {...base} {...p}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </svg>
  ),
  skip: (p: P) => (
    <svg {...base} {...p}>
      <path d="M6 12h12" />
    </svg>
  ),
};
