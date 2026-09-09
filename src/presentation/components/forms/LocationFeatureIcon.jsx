const FEATURE_ICONS = Object.freeze({
  maxPeople: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-4 2.5-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6m2 3c2 1 3 3 3 6" /></>,
  areaSqm: <><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /><path d="m9 9 6 6m0-6-6 6" /></>,
  roomCount: <><path d="M5 21V4h12a2 2 0 0 1 2 2v15M5 21h16" /><circle cx="15" cy="13" r=".8" fill="currentColor" stroke="none" /></>,
  bathroomCount: <><path d="M4 13h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2ZM7 13V6a3 3 0 0 1 6 0" /><path d="M7 20v1m10-1v1" /></>,
  ceilingHeightM: <><path d="M4 5h16M4 19h16M12 8v8m-3-5 3-3 3 3m-6 2 3 3 3-3" /></>,
  hasOutdoorSpace: <><circle cx="17" cy="7" r="3" /><path d="M17 2v1m0 8v1m5-5h-1M13 7h-1M4 21V11l5-6 5 6v10M2 21h20" /></>,
  vehicleAccess: <><path d="m5 11 2-5h10l2 5M4 11h16v7H4zM7 18v2m10-2v2" /><circle cx="7.5" cy="14.5" r="1" /><circle cx="16.5" cy="14.5" r="1" /></>,
  parkingAvailable: <><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M9 17V7h4a3 3 0 0 1 0 6H9" /></>,
  wifiAvailable: <><path d="M4 9a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 17a3 3 0 0 1 4 0" /><circle cx="12" cy="20" r="1" fill="currentColor" stroke="none" /></>,
});

export function LocationFeatureIcon({ type, compact = false }) {
  return <span className={`flex shrink-0 items-center justify-center rounded-lg bg-white/[0.055] text-white/65 ${compact ? "size-7" : "size-9"}`} aria-hidden="true">
    <svg className={compact ? "size-4" : "size-5"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {FEATURE_ICONS[type]}
    </svg>
  </span>;
}
