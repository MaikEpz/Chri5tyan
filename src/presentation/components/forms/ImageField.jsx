import { useEffect, useId, useMemo, useRef, useState } from "react";
import { IMAGE_UPLOAD_ACCEPT, IMAGE_UPLOAD_HINT, validateImageFile } from "../../../domain/media/imageUploadPolicy.js";
import { AsyncImage } from "../ui/AsyncImage.jsx";
import { PhotoPreview } from "./PhotoPreview.jsx";

function imageFileKey(file) {
  return [file.name, file.size, file.type, file.lastModified].join(":");
}

export function ImageField({ label, hint, name = "images", files = [], onFilesChange, maxFiles = 5, compact = false, currentImageUrl, currentImageLabel }) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [selectionError, setSelectionError] = useState("");
  const previews = useMemo(() => files.map((file) => ({ file, url: URL.createObjectURL(file) })), [files]);
  useEffect(() => () => previews.forEach(({ url }) => URL.revokeObjectURL(url)), [previews]);
  const addFiles = (event) => {
    setSelectionError("");
    try {
      Array.from(event.target.files || []).forEach((file) => validateImageFile(file));
    } catch (error) {
      setSelectionError(error.message);
      event.target.value = "";
      return;
    }
    if (maxFiles === 1) {
      const nextFile = event.target.files?.[0];
      if (nextFile) onFilesChange?.([nextFile]);
      event.target.value = "";
      return;
    }
    const knownFiles = new Set(files.map(imageFileKey));
    const nextFiles = [...files];
    Array.from(event.target.files || []).forEach((file) => {
      const key = imageFileKey(file);
      if (nextFiles.length < maxFiles && !knownFiles.has(key)) {
        knownFiles.add(key);
        nextFiles.push(file);
      }
    });
    if (nextFiles.length !== files.length) onFilesChange?.(nextFiles);
    event.target.value = "";
  };
  if (compact && maxFiles === 1) {
    const selected = previews[0];
    const src = selected?.url || currentImageUrl;
    return (
      <div className="grid min-w-0 gap-2">
        <span className="text-sm text-chris-muted">{label}</span>
        <input ref={inputRef} id={inputId} aria-label={label} className="sr-only" tabIndex={-1} type="file" accept={IMAGE_UPLOAD_ACCEPT} name={name} onChange={addFiles} />
        <div className="flex min-w-0 items-center gap-3">
          {src && <PhotoPreview src={src} label={selected ? `Previsualización de ${selected.file.name}` : currentImageLabel || label} />}
          <div className="grid min-w-0 flex-1 justify-items-start gap-2">
            <button type="button" onClick={() => inputRef.current?.click()} className="min-h-11 rounded-xl border border-white/20 bg-white/4 px-3 py-2 text-left text-sm font-medium text-white hover:border-white/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              {src ? "Cambiar imagen" : "Seleccionar imagen"}
            </button>
            <small className="text-xs text-chris-subtle">{hint}</small>
            <small className="text-xs text-chris-subtle">{IMAGE_UPLOAD_HINT}</small>
            {selectionError && <small role="alert" className="text-xs text-chris-danger">{selectionError}</small>}
            {selected && <>
              <span className="max-w-full truncate text-xs text-chris-muted" title={selected.file.name}>{selected.file.name}</span>
              <button type="button" aria-label={`Eliminar ${selected.file.name}`} className="min-h-10 text-xs text-chris-muted underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-white" onClick={() => onFilesChange?.([])}>{currentImageUrl ? "Deshacer cambio" : "Eliminar"}</button>
            </>}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="relative grid gap-2">
      <span className="flex justify-between gap-4 text-sm text-chris-muted">{label}<small className="text-right text-chris-subtle">{hint}</small></span>
      <input id={inputId} aria-label={label} className="peer sr-only" type="file" accept={IMAGE_UPLOAD_ACCEPT} multiple={maxFiles !== 1} name={name} onChange={addFiles} />
      <small className="text-xs text-chris-subtle">{IMAGE_UPLOAD_HINT}</small>
      {selectionError && <small role="alert" className="text-xs text-chris-danger">{selectionError}</small>}
      <label className="flex min-h-13 cursor-pointer items-center rounded-xl border border-dashed border-white/20 px-3.5 py-3 text-sm font-medium transition-colors hover:border-white/40 hover:bg-white/4 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white" htmlFor={inputId}>
        <strong>{files.length ? `${files.length} archivo${files.length > 1 ? "s" : ""}` : "Seleccionar imágenes"}</strong>
      </label>
      {previews.length > 0 && (
        <div className={compact ? "grid gap-3" : "file-preview-grid"} aria-label="Imágenes seleccionadas">
          {previews.map(({ file, url }) => compact ? (
            <figure className="m-0 flex min-w-0 items-center gap-3" key={imageFileKey(file)}>
              <PhotoPreview src={url} label={`Previsualización de ${file.name}`} />
              <figcaption className="grid min-w-0 gap-1">
                <span className="truncate text-xs text-chris-muted" title={file.name}>{file.name}</span>
                <button className="min-h-10 w-fit text-xs text-chris-muted underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-white" type="button" aria-label={`Eliminar ${file.name}`} onClick={() => onFilesChange?.(files.filter((item) => item !== file))}>Eliminar</button>
              </figcaption>
            </figure>
          ) : (
            <figure className="file-preview" key={imageFileKey(file)}>
              <AsyncImage wrapperClassName="aspect-[4/3]" className="h-full w-full object-cover" src={url} alt={`Previsualización de ${file.name}`} />
              <figcaption title={file.name}>{file.name}</figcaption>
              <button type="button" aria-label={`Eliminar ${file.name}`} onClick={() => onFilesChange?.(files.filter((item) => item !== file))}><span aria-hidden="true">×</span></button>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
