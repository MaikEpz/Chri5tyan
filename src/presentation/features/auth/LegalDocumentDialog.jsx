import { useEffect, useId, useRef } from "react";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { LegalDocumentContent } from "./LegalDocumentContent.jsx";

export function LegalDocumentDialog({ documents, kind, error = "", onRetry, onClose }) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = dialogRef.current;
    const siblings = [...document.body.children].filter((node) => !node.contains(dialog));
    const inert = siblings.map((node) => [node, node.inert]);
    siblings.forEach((node) => { node.inert = true; });
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.querySelector("button").focus();
    const keydown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeRef.current();
      }
      if (event.key === "Tab") {
        const controls = [...dialog.querySelectorAll("button, a[href], [tabindex]")].filter((node) => node.tabIndex >= 0 && !node.disabled);
        const first = controls[0]; const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", keydown, true);
    return () => {
      document.removeEventListener("keydown", keydown, true);
      document.body.style.overflow = overflow;
      inert.forEach(([node, value]) => { node.inert = value; });
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  useEffect(() => {
    const dialog = dialogRef.current;
    // A retry button disappears when the text arrives; keep focus in the reader.
    if (dialog && !dialog.contains(document.activeElement)) dialog.querySelector("button").focus();
  }, [documents, error]);
  const title = kind === "terms" ? "Términos y condiciones" : "Aviso de privacidad";
  const content = kind === "terms" ? documents?.termsText : documents?.privacyText;
  return (
    <Dialog ref={dialogRef} labelledBy={titleId} className="flex max-w-3xl flex-col p-5 sm:p-7">
      <div className="flex shrink-0 items-start justify-between gap-4">
        <div className="min-w-0"><h2 id={titleId} className="text-xl font-semibold text-white">{title}</h2><p className="mt-1 break-words text-xs text-white/50">Chri5tyan{documents && ` · Versión ${documents.version}`}</p>{documents?.reviewRequired && <p role="note" className="mt-2 inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/70">Borrador en revisión</p>}</div>
        <Button size="compact" variant="secondary" onClick={onClose}>Volver</Button>
      </div>
      {content ? (
        <article tabIndex={0} aria-label={`Contenido de ${title.toLowerCase()}`} className="mt-5 min-h-0 max-h-[65dvh] overflow-y-auto overscroll-contain pr-2 text-sm leading-relaxed text-white/70 focus-visible:outline-2 focus-visible:outline-white">
          <LegalDocumentContent text={content} />
        </article>
      ) : error ? (
        <div className="mt-5 grid gap-3"><p role="alert" className="text-sm text-white/70">{error}</p><Button variant="secondary" onClick={onRetry}>Reintentar documentos</Button></div>
      ) : (
        <p role="status" className="mt-5 text-sm text-white/60">Cargando documentos legales…</p>
      )}
    </Dialog>
  );
}
