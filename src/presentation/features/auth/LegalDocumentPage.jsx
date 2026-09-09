import { useState } from "react";
import chrisLogoUrl from "../../../assets/branding/chris-logo.svg";
import { Button } from "../../components/ui/Button.jsx";
import { LegalDocumentContent } from "./LegalDocumentContent.jsx";
import { useLegalDocuments } from "./useLegalDocuments.js";

export function LegalDocumentPage({ authSessionService, kind }) {
  const [attempt, setAttempt] = useState(0);
  const { documents, error } = useLegalDocuments(authSessionService, true, attempt);
  const title = kind === "terms" ? "Términos y condiciones" : "Aviso de privacidad";
  const content = kind === "terms" ? documents?.termsText : documents?.privacyText;
  const linkStyle = "inline-flex min-h-11 items-center rounded px-1 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-white";

  return (
    <div className="min-h-dvh bg-chris-background font-sans text-white">
      <a href="#documento" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded focus:bg-white focus:p-3 focus:text-black">Saltar al documento</a>
      <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-5 sm:px-8">
        <a href="../" aria-label="Chri5tyan — Ir al inicio" className="flex h-14 w-40 items-center rounded focus-visible:outline-2 focus-visible:outline-white"><img src={chrisLogoUrl} alt="Chri5tyan" className="h-full w-full translate-y-[43%] scale-175 object-contain" /></a>
        <nav aria-label="Documentos legales" className="flex flex-wrap gap-x-5 text-sm text-white/60">
          <a className={linkStyle} href="../terminos/" aria-current={kind === "terms" ? "page" : undefined}>Términos y condiciones</a>
          <a className={linkStyle} href="../privacidad/" aria-current={kind === "privacy" ? "page" : undefined}>Privacidad</a>
        </nav>
      </header>
      <main id="documento" tabIndex={-1} className="mx-auto w-full max-w-3xl px-5 pb-12 pt-6 outline-none sm:px-8 sm:pt-12">
        <h1 className="m-0 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h1>
        {documents && <p className="mt-3 break-words text-xs text-white/50">Versión {documents.version}</p>}
        {documents?.reviewRequired && <p role="note" className="mt-5 rounded-xl bg-white/5 p-4 text-sm leading-relaxed text-white/70"><strong className="font-medium text-white">Borrador en revisión.</strong> Pendiente de completar y aprobar antes de su publicación definitiva.</p>}
        <div className="mt-8" aria-busy={!documents && !error}>
          {content ? (
            <article aria-label={title} className="text-sm leading-7 text-white/70 sm:text-base sm:leading-8">
              <LegalDocumentContent text={content} headingLevel={2} />
            </article>
          ) : error ? (
            <div className="grid justify-items-start gap-3"><p role="alert">{error}</p><Button variant="secondary" onClick={() => setAttempt((value) => value + 1)}>Reintentar documentos</Button></div>
          ) : <p role="status" className="text-sm text-white/60">Cargando documentos legales…</p>}
        </div>
      </main>
      <footer className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-4 px-5 pb-8 text-xs text-white/50 sm:px-8">
        <span>Chri5tyan</span><a href="../" className={linkStyle}>Volver al inicio</a>
      </footer>
    </div>
  );
}
