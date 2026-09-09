import { useEffect, useId, useRef, useState } from "react";
import { IMAGE_UPLOAD_ACCEPT, IMAGE_UPLOAD_HINT, validateImageFile } from "../../../domain/media/imageUploadPolicy.js";
import { PhotoPreview } from "./PhotoPreview.jsx";

const actionClass = "inline-flex min-h-9 items-center justify-center rounded-lg border border-white/18 bg-white/7 px-2.5 text-xs font-semibold text-white/85 transition-colors hover:border-white/35 hover:bg-white/12 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const coverActionClass = "inline-flex min-h-9 w-full items-center justify-center rounded-lg border border-white bg-white px-3 text-xs font-semibold text-black transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const removeActionClass = "inline-flex min-h-9 items-center justify-center rounded-lg border border-red-300/20 bg-red-300/7 px-2.5 text-xs font-semibold text-red-100/85 transition-colors hover:border-red-200/40 hover:bg-red-300/12 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-200";

export function ImageSlotsField({ slots, onChange, coverIndex = null, onCoverChange, maxSlots = 4, name = "additionalPhotos" }) {
  const count = slots.filter(Boolean).length;
  const updateSlot = (index, entry) => {
    const next = Array.from({ length: Math.max(slots.length, maxSlots) }, (_, position) => position === index ? entry : slots[position] ?? null);
    const main = next.slice(0, maxSlots);
    const overflow = next.slice(maxSlots).filter(Boolean);
    // Keep legacy photos recoverable, bringing them into a free slot after removal.
    for (let position = 0; position < maxSlots && overflow.length; position += 1) {
      if (!main[position]) main[position] = overflow.shift();
    }
    const updated = [...main, ...overflow];
    onChange(updated);
    if (!entry && coverIndex === index) onCoverChange?.(updated.findIndex(Boolean) >= 0 ? updated.findIndex(Boolean) : null);
    if (entry && coverIndex == null) onCoverChange?.(index);
  };

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap justify-between gap-2 text-xs text-white/55">
        <span>{IMAGE_UPLOAD_HINT}</span>
        <span aria-live="polite">{count}/{maxSlots} seleccionadas</span>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Espacios para fotografías adicionales">
        {Array.from({ length: maxSlots }, (_, index) => (
          <ImageSlot key={index} index={index} entry={slots[index]} name={name} slots={slots} isCover={coverIndex === index} disabled={!slots[index] && count >= maxSlots} onCover={() => onCoverChange?.(index)} onChange={(entry) => updateSlot(index, entry)} />
        ))}
      </div>
      {slots.slice(maxSlots).some(Boolean) && (
        <div className="grid gap-3 rounded-xl bg-white/3 p-3">
          <p className="m-0 text-xs text-white/65">Conservas fotos anteriores al límite de cuatro. Elimina las que no quieras mantener antes de guardar.</p>
          {slots.slice(maxSlots).map((entry, offset) => entry && (
            <div key={offset} className="flex items-center gap-3">
              <PhotoPreview src={entry.photo?.url} label={`Fotografía adicional ${maxSlots + offset + 1}`} />
              <button className={removeActionClass} type="button" aria-label={`Eliminar fotografía adicional ${maxSlots + offset + 1}`} onClick={() => updateSlot(maxSlots + offset, null)}>Eliminar</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ImageSlot({ entry, index, name, slots, isCover, disabled, onCover, onChange }) {
  const inputRef = useRef(null);
  const errorId = useId();
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(null);
  const file = entry?.file;
  const label = `Fotografía adicional ${index + 1}`;
  useEffect(() => {
    setError("");
    if (!file) { setPreview(null); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file, entry?.photo]);
  const src = file ? (preview?.file === file ? preview.url : null) : entry?.photo?.url;

  const select = (event) => {
    const selected = event.target.files?.[0];
    event.target.value = "";
    if (!selected || disabled) return;
    try {
      validateImageFile(selected);
      const duplicate = slots.some((slot, position) => position !== index && slot?.file && ["name", "size", "type", "lastModified"].every((key) => slot.file[key] === selected[key]));
      if (duplicate) throw new Error("Esta foto ya está en otro espacio.");
      setError("");
      onChange({ file: selected });
    } catch (failure) {
      setError(failure.message);
    }
  };

  return (
    <div className="grid min-w-0 content-start gap-2 rounded-xl bg-white/3 p-3" role="group" aria-label={`Espacio para fotografía adicional ${index + 1}`}>
      <div className="flex items-center justify-between gap-2"><span className="text-xs font-medium text-white/65">Foto {index + 1}</span>{isCover && <span className="rounded-full bg-white px-2 py-1 text-[0.58rem] font-semibold text-black">Portada</span>}</div>
      <input ref={inputRef} className="sr-only" tabIndex={-1} type="file" accept={IMAGE_UPLOAD_ACCEPT} name={name} aria-label={label} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} disabled={disabled} onChange={select} />
      {entry ? (
        <>
          <div className="flex h-32 items-center justify-center">
            <PhotoPreview src={src} label={label} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {!isCover && <button className={`${coverActionClass} col-span-2`} type="button" aria-label={`Usar fotografía adicional ${index + 1} como portada`} onClick={onCover}>Usar como portada</button>}
            <button className={actionClass} type="button" aria-label={`Cambiar fotografía adicional ${index + 1}`} onClick={() => inputRef.current?.click()}>Cambiar</button>
            <button className={removeActionClass} type="button" aria-label={`Eliminar fotografía adicional ${index + 1}`} onClick={() => onChange(null)}>Eliminar</button>
          </div>
        </>
      ) : (
        <button type="button" disabled={disabled} onClick={() => inputRef.current?.click()} aria-label={`Añadir fotografía adicional ${index + 1}`} className="flex min-h-44 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-transparent px-2 text-xs text-white/65 transition-colors hover:border-white/40 hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-40" aria-describedby={error ? errorId : undefined}>
          <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 8v8m-4-4h8" /></svg>
          Añadir foto
        </button>
      )}
      <span className="block h-4 truncate text-xs text-white/45" title={file?.name}>{file?.name}</span>
      {error && <small id={errorId} role="alert" className="text-xs text-red-200">{error}</small>}
    </div>
  );
}
