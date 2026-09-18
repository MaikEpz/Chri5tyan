import { passwordPolicyChecks } from "../../../domain/auth/passwordPolicy.js";

export function PasswordRequirements({ password }) {
  const checks = passwordPolicyChecks(password);
  return (
    <div className="grid gap-2 rounded-xl border border-white/10 bg-white/4 p-3" aria-live="polite">
      <p className="m-0 text-xs font-semibold text-white/70">La contraseña debe cumplir:</p>
      <ul className="m-0 grid list-none grid-cols-1 gap-x-3 gap-y-1 p-0 sm:grid-cols-2">
        {checks.map((check) => (
          <li
            key={check.id}
            className={check.valid ? "text-xs text-emerald-300" : "text-xs text-white/65"}
          >
            <span aria-hidden="true">{check.valid ? "✓" : "○"}</span>{" "}{check.label}
            <span className="sr-only">: {check.valid ? "cumplido" : "pendiente"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
