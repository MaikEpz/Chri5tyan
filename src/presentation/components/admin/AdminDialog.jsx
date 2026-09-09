import { useEffect, useId, useRef } from "react";
import { AdminIcon } from "./AdminIcon.jsx";
import { Button } from "../ui/Button.jsx";
import { Dialog } from "../ui/Dialog.jsx";

export function AdminDialog({ title, children, onClose, closeDisabled = false }) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    closeRef.current?.focus();
    return () => previousFocus?.focus?.();
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === "Escape" && !closeDisabled) {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const controls = [...dialogRef.current.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')];
    if (!controls.length) { event.preventDefault(); dialogRef.current.focus(); return; }
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  return (
    <Dialog ref={dialogRef} tabIndex={-1} onKeyDown={handleKeyDown} className="max-w-4xl p-0" labelledBy={titleId}>
      <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-white/8 bg-chris-panel/95 px-5 py-4 backdrop-blur-xl sm:px-6">
        <h2 id={titleId} className="m-0 min-w-0 text-xl font-semibold sm:text-2xl">{title}</h2>
        <Button ref={closeRef} className="shrink-0" disabled={closeDisabled} size="icon" variant="ghost" aria-label={`Cerrar ${title}`} onClick={onClose}>
          <AdminIcon name="close" />
        </Button>
      </header>
      <div className="px-5 pt-4 pb-5 sm:px-6 sm:pb-6">{children}</div>
    </Dialog>
  );
}
