export function CheckboxField({ children, className = "", ...props }) {
  return (
    <label className={`group flex cursor-pointer items-center gap-3 text-sm text-white/70 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-45 ${className}`}>
      <input
        className="chris-checkbox-input peer sr-only"
        type="checkbox"
        {...props}
      />
      <span
        aria-hidden="true"
        className="chris-checkbox-control flex size-[1.125rem] shrink-0 items-center justify-center rounded-[0.3rem] border border-white/25 bg-white/[0.04] text-chris-black transition-[border-color,background-color,box-shadow] group-hover:border-white/45 peer-checked:border-white peer-checked:bg-white peer-checked:[&_svg]:opacity-100 peer-checked:[&_svg]:scale-100 peer-focus-visible:ring-2 peer-focus-visible:ring-white/40 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-chris-panel"
      >
        <svg className="size-3.5 fill-none stroke-current opacity-0 scale-75 transition-all duration-150 ease-out" viewBox="0 0 16 16">
          <path d="m3.25 8.2 2.9 2.9 6.6-6.6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" />
        </svg>
      </span>
      {children && <span>{children}</span>}
    </label>
  );
}
