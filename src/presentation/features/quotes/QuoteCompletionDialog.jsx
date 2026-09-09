import { useEffect, useId, useRef, useState } from "react";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { TextField } from "../../components/ui/TextField.jsx";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const focusableSelector = "button, a, textarea, [tabindex]";
const linkClass = "flex min-h-11 items-center justify-center rounded-xl border px-4 py-3 text-center text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-disabled:cursor-not-allowed aria-disabled:opacity-45";

export function QuoteCompletionDialog({ snapshot, exportProductionQuoteUseCase, whatsappNumber, onClose, returnFocusRef }) {
  const titleId = useId();
  const helpId = useId();
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const preparationRef = useRef(null);
  const actionLock = useRef(false);
  const unlockTimer = useRef(null);
  const [attempt, setAttempt] = useState(0);
  const [preparedPdf, setPreparedPdf] = useState(null);
  const [preparationError, setPreparationError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [downloadRequested, setDownloadRequested] = useState(false);
  const total = usd.format(snapshot.pricing.total);
  const [message, setMessage] = useState(() => `Hola, quisiera coordinar una producción de ${snapshot.production.name} (${snapshot.production.format}). El total estimado de mi cotización es ${usd.format(snapshot.pricing.total)}.`);
  const number = String(whatsappNumber ?? "").replace(/[+\s()-]/g, "");
  const validNumber = /^[1-9]\d{7,14}$/.test(number);
  const whatsappUrl = validNumber ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
  const recipient = number === "593967014787" ? "+593 96 701 4787" : `+${number}`;
  const ready = Boolean(preparedPdf) && !busy;

  useEffect(() => {
    let active = true;
    setPreparedPdf(null);
    setPreparationError("");
    // Retain the pending operation through StrictMode's effect replay.
    const previous = preparationRef.current;
    if (!previous || previous.attempt !== attempt || previous.snapshot !== snapshot || previous.useCase !== exportProductionQuoteUseCase) {
      preparationRef.current = {
        attempt, snapshot, useCase: exportProductionQuoteUseCase,
        promise: Promise.resolve().then(() => exportProductionQuoteUseCase.prepare(snapshot)),
      };
    }
    preparationRef.current.promise.then(
      (pdf) => { if (active) setPreparedPdf(pdf); },
      () => { if (active) setPreparationError("No se pudo preparar el PDF. Inténtalo nuevamente."); },
    );
    return () => { active = false; };
  }, [attempt, snapshot, exportProductionQuoteUseCase]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = returnFocusRef?.current ?? document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const background = [...document.body.children].filter((element) => !element.contains(dialog));
    const inertStates = background.map((element) => [element, element.inert]);
    background.forEach((element) => { element.inert = true; });
    document.body.style.overflow = "hidden";
    dialog.querySelector("button").focus();
    const handleKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeRef.current();
      } else if (event.key === "Tab") {
        const controls = [...dialog.querySelectorAll(focusableSelector)].filter((element) => element.tabIndex >= 0 && !element.disabled);
        const first = controls[0];
        const last = controls.at(-1);
        if (!dialog.contains(document.activeElement) || (event.shiftKey && document.activeElement === first)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKey, true);
    return () => {
      document.removeEventListener("keydown", handleKey, true);
      document.body.style.overflow = previousOverflow;
      inertStates.forEach(([element, inert]) => { element.inert = inert; });
      if (previousFocus?.isConnected) previousFocus.focus();
      clearTimeout(unlockTimer.current);
    };
  }, [returnFocusRef]);

  const startAction = (event, download) => {
    if (!preparedPdf || actionLock.current) {
      event.preventDefault();
      return;
    }
    actionLock.current = true;
    setBusy(true);
    unlockTimer.current = setTimeout(() => {
      actionLock.current = false;
      setBusy(false);
    }, 800);
    if (download) {
      setDownloadError("");
      try {
        // Synchronous: the link's default action can open WhatsApp on this same click.
        exportProductionQuoteUseCase.download(preparedPdf);
        setDownloadRequested(true);
      } catch {
        event.preventDefault();
        setDownloadError("No se pudo iniciar la descarga. Vuelve a descargar el PDF o abre el chat por separado.");
      }
    }
  };

  return (
    <Dialog ref={dialogRef} labelledBy={titleId} className="max-w-xl p-5 sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="mb-1 text-xs font-medium tracking-widest text-white/50 uppercase">Tu cotización</p>
          <h2 id={titleId} className="text-xl font-semibold text-white sm:text-2xl">Coordina tu producción</h2>
        </div>
        <Button variant="ghost" size="icon" className="shrink-0" aria-label="Cerrar cotización" onClick={() => closeRef.current()}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </Button>
      </div>
      <div className="my-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/5 p-4">
        <div className="min-w-0 text-sm text-white/65">
          <p>{snapshot.production.name} · {snapshot.production.format}</p>
          <p className="mt-1 text-xs">Total estimado · USD</p>
        </div>
        <strong className="text-3xl font-semibold text-white">{total}</strong>
      </div>
      <p className="mb-4 text-sm text-white/65">WhatsApp · <span className="whitespace-nowrap text-white">{validNumber ? recipient : "Destinatario no disponible"}</span></p>
      <TextField multiline label="Mensaje para WhatsApp" rows={4} value={message} onChange={(event) => setMessage(event.target.value)} />
      <div className="mt-4" aria-busy={!preparedPdf && !preparationError}>
        {!preparedPdf && !preparationError && <p role="status" className="mb-3 text-sm text-white/65">Preparando PDF…</p>}
        {preparationError && (
          <div className="mb-3">
            <p role="alert" className="mb-2 text-sm text-red-200">{preparationError}</p>
            <Button variant="secondary" size="compact" onClick={() => setAttempt((value) => value + 1)}>Reintentar</Button>
          </div>
        )}
        {preparedPdf && <p role="status" className="mb-3 text-xs text-white/55">{downloadRequested ? "Descarga solicitada. Si no aparece, puedes volver a descargar el PDF." : "PDF listo para descargar."}</p>}
        {downloadError && <p role="alert" className="mb-3 text-sm text-red-200">{downloadError}</p>}
        {!validNumber && <p role="alert" className="mb-3 text-sm text-red-200">El contacto de WhatsApp no está configurado correctamente. Puedes descargar tu cotización.</p>}
        <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
          <Button variant="secondary" className="text-sm" disabled={!ready} onClick={(event) => startAction(event, true)}>Descargar PDF</Button>
          <a className={`${linkClass} border-white bg-white text-black hover:bg-neutral-200`} href={preparedPdf ? whatsappUrl : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!ready || !validNumber} tabIndex={ready && validNumber ? 0 : -1} aria-describedby={helpId} onClick={(event) => {
            if (!validNumber) { event.preventDefault(); return; }
            startAction(event, true);
          }}>Descargar y abrir WhatsApp</a>
        </div>
        <p id={helpId} className="mt-3 text-xs leading-relaxed text-white/60">Después de abrir el chat, adjunta el PDF descargado.</p>
        <a className={`${linkClass} mt-2 border-transparent text-white/70 hover:bg-white/5 hover:text-white`} href={preparedPdf ? whatsappUrl : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!ready || !validNumber} tabIndex={ready && validNumber ? 0 : -1} onClick={(event) => startAction(event, false)}>Abrir solo WhatsApp</a>
      </div>
    </Dialog>
  );
}
