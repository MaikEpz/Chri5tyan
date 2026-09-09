import { passwordPolicyChecks } from "../../../domain/auth/passwordPolicy.js";

export function PasswordRequirements({ password, showStatus = true }) {
  const checks = passwordPolicyChecks(password);
  return (
    <div className="grid gap-2 rounded-xl border border-white/10 bg-white/4 p-3" aria-live="polite">
      <p className="m-0 text-xs font-semibold text-white/70">La contraseña debe incluir:</p>
      <ul className="m-0 grid list-none grid-cols-1 gap-x-3 gap-y-1 p-0 sm:grid-cols-2">
        {checks.map((check) => (
          <li
            key={check.id}
            className={showStatus && check.valid ? "text-xs text-white/85" : "text-xs text-white/45"}
          >
            <span aria-hidden="true">{showStatus ? (check.valid ? "✓" : "○") : "•"}</span>{" "}{check.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
