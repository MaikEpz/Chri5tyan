import { classNames } from "../ui/classNames.js";

const ICONS = Object.freeze({
  overview: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
  casting: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.7-4 3.1-6 7-6s6.3 2 7 6" /></>,
  location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  equipment: <><rect x="3" y="7" width="14" height="11" rx="2" /><path d="m17 11 4-2v7l-4-2M7 7l1.5-3h4L14 7" /></>,
  portfolio: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="m10 9 5 3-5 3Z" /></>,
  catalogs: <><path d="M4 6h8M16 6h4M4 12h3M11 12h9M4 18h10M18 18h2" /><circle cx="14" cy="6" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="16" cy="18" r="2" /></>,
  quotes: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
  privacy: <><path d="M12 3 5 6v5c0 4.7 2.7 8 7 10 4.3-2 7-5.3 7-10V6Z" /><path d="m9 12 2 2 4-5" /></>,
  gender: <><circle cx="10" cy="10" r="5" /><path d="m14 6 5-3M15 3h4v4M6.5 13.5 3 17m0-3v3h3" /></>,
  skin: <><path d="M12 3s6 6.2 6 11a6 6 0 0 1-12 0c0-4.8 6-11 6-11Z" /><path d="M9 15c.5 1.4 1.5 2 3 2" /></>,
  culture: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9S14.5 18.5 12 21M12 3C9.5 5.5 8.5 8.5 8.5 12S9.5 18.5 12 21" /></>,
  shirt: <path d="m8 4-5 3 2 5 3-1v9h8v-9l3 1 2-5-5-3c-.7 1.3-2 2-4 2S8.7 5.3 8 4Z" />,
  hair: <><path d="M5 13c0-6 2.5-9 7-9s7 3 7 9v7H5Z" /><path d="M8 5c0 4 2 6 6 6M13 4c0 3 2 5 6 6" /></>,
  eye: <><path d="M2.5 12s3.5-5 9.5-5 9.5 5 9.5 5-3.5 5-9.5 5-9.5-5-9.5-5Z" /><circle cx="12" cy="12" r="2.5" /></>,
  artistic: <><path d="m12 3 2.5 5.5L20 11l-5.5 2.5L12 19l-2.5-5.5L4 11l5.5-2.5Z" /><path d="m19 3 .7 1.3L21 5l-1.3.7L19 7l-.7-1.3L17 5l1.3-.7Z" /></>,
  language: <><path d="M4 5h16v11H9l-5 4Z" /><path d="M8 9h8M8 12h5" /></>,
  experience: <><path d="M8 7V5c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v2" /><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M3 12c5 2 13 2 18 0M10 12h4" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  save: <><path d="M5 4h12l2 2v14H5Z" /><path d="M8 4v6h8V4M8 20v-6h8v6" /></>,
  disable: <><circle cx="12" cy="12" r="9" /><path d="m6 6 12 12" /></>,
});

export function AdminIcon({ name, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      className={classNames("admin-icon", className)}
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      {ICONS[name] || ICONS.catalogs}
    </svg>
  );
}
