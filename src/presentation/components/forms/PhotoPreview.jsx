import { useEffect, useRef, useState } from "react";
import { AsyncImage } from "../ui/AsyncImage.jsx";
import { Dialog } from "../ui/Dialog.jsx";

export function PhotoPreview({ src, label }) {
  const [open, setOpen] = useState(false);
  const [readySrc, setReadySrc] = useState(null);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      } else if (event.key === "Tab") {
        event.preventDefault();
        closeRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      triggerRef.current?.focus();
    };
  }, [open]);

  return (
    <>
      <button ref={triggerRef} type="button" aria-label={`Ampliar ${label}`} disabled={!src || readySrc !== src} onClick={() => setOpen(true)} className="relative block size-20 shrink-0 overflow-hidden rounded-lg bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default">
        <AsyncImage src={src} alt={label} wrapperClassName="h-full w-full" className="h-full w-full object-cover" errorMessage="Sin imagen" loading="lazy" onReady={() => setReadySrc(src)} onError={() => setReadySrc(null)} />
        {readySrc === src && <span className="absolute inset-x-0 bottom-0 bg-black/65 py-1 text-center text-[0.6rem] text-white" aria-hidden="true">Ampliar</span>}
      </button>
      {open && (
        <Dialog aria-label={label} className="max-w-4xl p-4">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="m-0 text-base font-medium">{label}</h2>
            <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="min-h-11 shrink-0 rounded-lg border border-white/20 px-3 text-sm focus-visible:outline-2 focus-visible:outline-white">Cerrar imagen</button>
          </div>
          <AsyncImage src={src} alt={label} wrapperClassName="w-full" className="max-h-[70dvh] w-full object-contain" />
        </Dialog>
      )}
    </>
  );
}
