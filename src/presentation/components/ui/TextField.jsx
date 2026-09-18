import { useId, useState } from "react";
import { classNames } from "./classNames.js";

function PasswordVisibilityIcon({ visible }) {
  return (
    <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      {visible ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
          <path d="M9.9 4.3A10.8 10.8 0 0 1 12 4c5.3 0 9 5.1 9 8 0 1.1-.5 2.4-1.5 3.7" />
          <path d="M6.6 6.6C4.3 8 3 10.3 3 12c0 2.9 3.7 8 9 8 1.7 0 3.2-.5 4.5-1.2" />
        </>
      ) : (
        <>
          <path d="M3 12c0-2.9 3.7-8 9-8s9 5.1 9 8-3.7 8-9 8-9-5.1-9-8Z" />
          <circle cx="12" cy="12" r="2.5" />
        </>
      )}
    </svg>
  );
}

export function TextField({
  className = "",
  hint,
  id,
  label,
  labelAction,
  multiline = false,
  prefix,
  type = "text",
  ...props
}) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const generatedId = useId();
  const controlId = id || generatedId;
  const controlClass = "min-h-12 w-full rounded-xl border border-white/15 bg-chris-surface px-3.5 py-3 text-white outline-none transition-colors placeholder:text-white/30 focus:border-white/35 focus:ring-2 focus:ring-white/10 aria-invalid:border-red-400/80 aria-invalid:focus:border-red-400 aria-invalid:focus:ring-red-400/20 data-[valid=true]:border-emerald-400/80 data-[valid=true]:focus:border-emerald-400 data-[valid=true]:focus:ring-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-50";
  const Control = multiline ? "textarea" : "input";
  const isPassword = !multiline && type === "password";
  const visibilityLabel = `${passwordVisible ? "Ocultar" : "Mostrar"} ${String(label).toLocaleLowerCase("es")}`;

  const renderControl = (extraClass = "") => {
    const control = (
      <Control
        id={controlId}
        className={classNames(controlClass, extraClass, multiline && "min-h-32 resize-y", isPassword && "pr-12")}
        type={multiline ? undefined : (isPassword && passwordVisible ? "text" : type)}
        {...props}
      />
    );

    if (!isPassword) return control;

    return (
      <span
        className="relative block min-w-0 flex-1"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setPasswordVisible(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && passwordVisible) {
            event.preventDefault();
            setPasswordVisible(false);
          }
        }}
      >
        {control}
        <button
          type="button"
          className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-white/50 transition-colors hover:bg-white/7 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white disabled:pointer-events-none disabled:opacity-35"
          aria-label={visibilityLabel}
          aria-pressed={passwordVisible}
          title={visibilityLabel}
          disabled={props.disabled}
          onClick={() => setPasswordVisible((visible) => !visible)}
        >
          <PasswordVisibilityIcon visible={passwordVisible} />
        </button>
      </span>
    );
  };

  return (
    <div className={classNames("grid gap-1.5 text-xs text-white/60", className)}>
      <span className="flex min-w-0 items-center justify-between gap-2">
        <label htmlFor={controlId}>
          {label}
          {hint && <small className="ml-1 text-white/35">{hint}</small>}
        </label>
        {labelAction}
      </span>
      {prefix ? (
        <span className="flex min-w-0">
          <span
            className="flex min-h-12 shrink-0 items-center rounded-l-xl border border-r-0 border-white/15 bg-white/7 px-3.5 font-semibold text-white/70"
            aria-hidden="true"
          >
            {prefix}
          </span>
          {renderControl("min-w-0 rounded-l-none")}
        </span>
      ) : (
        renderControl()
      )}
    </div>
  );
}
