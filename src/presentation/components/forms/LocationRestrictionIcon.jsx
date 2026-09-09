const ICON_PATHS = Object.freeze({
  photographyAllowed: <><rect x="3" y="6" width="18" height="13" rx="3" /><path d="m8 6 1.4-2h5.2L16 6" /><circle cx="12" cy="12.5" r="3.2" /></>,
  videoAllowed: <><rect x="3" y="6" width="13" height="12" rx="3" /><path d="m16 10 5-2.5v9L16 14" /></>,
  commercialProductionsAllowed: <><path d="M4 8h16v11H4zM4 8l2-4h16l-2 4M8 4 6 4m0-4 6 4" /><path d="M8 13h8" /></>,
  eventsAllowed: <><path d="M5 21 8 9l7 7L5 21Z" /><path d="m13 5 1-2m3 5 3-1m-7 2 5-5M9 5 8 3m10 10 2 1" /></>,
  noiseAllowed: <><path d="M4 10v4h3l4 4V6l-4 4H4Z" /><path d="M15 9a4 4 0 0 1 0 6m2.5-8.5a8 8 0 0 1 0 11" /></>,
  musicAllowed: <><path d="M9 18V6l10-2v12" /><circle cx="6" cy="18" r="3" /><circle cx="16" cy="16" r="3" /></>,
  artificialSmokeAllowed: <><path d="M5 17h12a4 4 0 0 0 .4-8A6 6 0 0 0 6 8.5 4.5 4.5 0 0 0 5 17Z" /><path d="M8 21h8" /></>,
  petsAllowed: <><path d="M5 10V4l4 3a8 8 0 0 1 6 0l4-3v10a7 7 0 0 1-14 0v-4Z" /><path d="M9 13h.01M15 13h.01M10 17h4" /></>,
  foodAllowed: <><path d="M6 3v7m-3-7v4a3 3 0 0 0 6 0V3M6 10v11M15 3v18M15 3c4 2 5 6 0 10" /></>,
  decorationChangesAllowed: <><rect x="3" y="5" width="14" height="14" rx="2" /><circle cx="7.5" cy="9.5" r="1.5" /><path d="m5 16 3.5-3.5 2.5 2.5 2-2 4 4M20 3v4m-2-2h4m-2 6v2m-1-1h2" /></>,
  furnitureMovingAllowed: <><path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M4 11h16v7H4zM7 18v3m10-3v3" /><path d="m2 8 2-2 2 2m12 0 2-2 2 2" /></>,
});

export function LocationRestrictionIcon({ type, compact = false }) {
  return <span className={`location-restriction-icon flex shrink-0 items-center justify-center rounded-lg bg-white/[0.055] text-white/65 transition-colors ${compact ? "size-7" : "size-9"}`} aria-hidden="true">
    <svg className={compact ? "size-4" : "size-5"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {ICON_PATHS[type]}
    </svg>
  </span>;
}
