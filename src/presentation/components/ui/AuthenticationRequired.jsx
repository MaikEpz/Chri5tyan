import { useId } from "react";
import { Button } from "./Button.jsx";

export function AuthenticationRequired({ description, onLogin, title }) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="my-6 grid min-h-64 content-center justify-items-start gap-4 rounded-chris-card bg-white/3 p-[clamp(1.25rem,4vw,2.5rem)]"
    >
      <span className="config-kicker">Acceso requerido</span>
      <h2 className="m-0 max-w-2xl text-[clamp(1.7rem,4vw,2.8rem)] leading-tight font-semibold text-white" id={titleId}>
        {title}
      </h2>
      <p className="m-0 max-w-xl text-sm leading-relaxed text-chris-muted sm:text-base">
        {description}
      </p>
      <Button onClick={onLogin}>Iniciar sesión</Button>
    </section>
  );
}
