import { classNames } from "./classNames.js";

export function SegmentedControl({ items, label, onChange, value }) {
  return (
    <div
      className="grid grid-cols-2 gap-4"
      role="tablist"
      aria-label={label}
    >
      {items.map(([itemValue, itemLabel]) => {
        const selected = itemValue === value;
        return (
          <button
            key={itemValue}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={classNames(
              "min-h-12 cursor-pointer border-0 border-b-2 bg-transparent px-1 pb-3 pt-1 text-center text-lg font-semibold leading-snug tracking-tight transition-colors focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-xl",
              selected ? "border-white text-white" : "border-transparent text-white/45 hover:text-white/80",
            )}
            onClick={() => onChange(itemValue)}
            onKeyDown={(event) => {
              const index = items.findIndex(([key]) => key === itemValue);
              const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
                : event.key === "ArrowRight" ? (index + 1) % items.length
                  : event.key === "ArrowLeft" ? (index - 1 + items.length) % items.length : null;
              if (nextIndex === null) return;
              event.preventDefault();
              const nextTab = event.currentTarget.parentElement.querySelectorAll('[role="tab"]')[nextIndex];
              onChange(items[nextIndex][0]);
              nextTab.focus();
            }}
          >
            {itemLabel}
          </button>
        );
      })}
    </div>
  );
}
