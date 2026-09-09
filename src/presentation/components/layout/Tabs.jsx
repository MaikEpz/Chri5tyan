import { classNames } from "../ui/classNames.js";

export function Tabs({ value, onChange, items, label, mobileMenu = false }) {
  const selectedValue = items.some(([id]) => id === value) ? value : items[0]?.[0] || "";
  return (
    <>
      {mobileMenu && <label className="relative my-6 grid gap-1.5 sm:hidden">
        <span className="text-[0.68rem] font-semibold tracking-[0.14em] text-white/40 uppercase">Sección</span>
        <select
          aria-label={label}
          className="min-h-12 w-full appearance-none rounded-xl border border-white/10 bg-white/[0.055] px-4 py-2 pr-11 text-sm font-semibold text-white outline-none transition-colors focus:border-white/30 focus:ring-2 focus:ring-white/10"
          value={selectedValue}
          onChange={(event) => onChange(event.target.value)}
        >
          {items.map(([id, itemLabel]) => <option key={id} value={id}>{itemLabel}</option>)}
        </select>
        <svg className="pointer-events-none absolute right-4 bottom-4 size-4 text-white/55" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
      </label>}
      <div className={classNames("workspace-tabs my-10 w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/4 p-1 [scrollbar-width:none]", mobileMenu ? "hidden sm:flex" : "flex")} role="tablist" aria-label={label}>
        {items.map(([id, itemLabel]) => (
          <button key={id} type="button" role="tab" aria-selected={value === id} className={classNames("shrink-0 cursor-pointer rounded-full border-0 px-4 py-3 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white", value === id ? "bg-neutral-100 text-chris-background" : "bg-transparent text-white/55 hover:text-white")} onClick={() => onChange(id)}>{itemLabel}</button>
        ))}
      </div>
    </>
  );
}
