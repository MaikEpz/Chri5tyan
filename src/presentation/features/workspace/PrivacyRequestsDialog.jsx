import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const REQUEST_TYPES = Object.freeze([
  ["ACCESS", "Acceso a mis datos"],
  ["RECTIFICATION", "Corrección o actualización"],
  ["DELETION", "Eliminación"],
  ["OBJECTION", "Oposición"],
  ["RESTRICTION", "Limitación del tratamiento"],
  ["PORTABILITY", "Portabilidad"],
  ["REVOCATION", "Revocación de autorización"],
]);

const STATUS_LABELS = Object.freeze({
  RECEIVED: "Recibida",
  IDENTITY_VERIFIED: "Identidad verificada",
  IN_PROGRESS: "En gestión",
  NEEDS_INFORMATION: "Necesita información",
  COMPLETED: "Completada",
  REJECTED: "Rechazada",
});

export function PrivacyRequestsDialog({ service, onClose }) {
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [requestType, setRequestType] = useState("ACCESS");
  const [details, setDetails] = useState("");

  const load = async (signal) => {
    setLoading(true);
    setError("");
    try {
      const page = await service.listMyPrivacyRequests({ page: 0, size: 50, sort: "createdAt,desc" }, signal);
      setRequests(page?.content || []);
    } catch (requestError) {
      if (requestError?.name !== "AbortError") setError(requestError?.message || "No se pudieron consultar tus solicitudes.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      controller.abort();
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const submit = async (event) => {
    event.preventDefault();
    if (!details.trim()) {
      setError("Describe claramente tu solicitud.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const created = await service.createPrivacyRequest({ requestType, details: details.trim() });
      setRequests((current) => [created, ...current]);
      setDetails("");
    } catch (requestError) {
      setError(requestError?.message || "No se pudo registrar la solicitud.");
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="privacy-dialog-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={panelRef} className="privacy-dialog" role="dialog" aria-modal="true" aria-labelledby="privacy-dialog-title">
        <header>
          <div><small>Cuenta y privacidad</small><h2 id="privacy-dialog-title">Mis datos personales</h2></div>
          <button ref={closeRef} type="button" aria-label="Cerrar solicitudes de privacidad" onClick={onClose}>×</button>
        </header>

        <p className="privacy-dialog-intro">Puedes ejercer gratuitamente tus derechos. Confirmaremos la recepción ahora y mostraremos una fecha límite de atención.</p>

        <form className="privacy-request-form" onSubmit={submit}>
          <label>
            Derecho que deseas ejercer
            <select value={requestType} onChange={(event) => setRequestType(event.target.value)}>
              {REQUEST_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Describe tu solicitud
            <textarea maxLength="2000" rows="4" value={details} onChange={(event) => setDetails(event.target.value)} />
          </label>
          <p>No envíes contraseñas ni documentos que no sean necesarios.</p>
          {error && <p className="privacy-request-error" role="alert">{error}</p>}
          <button type="submit" disabled={submitting}>{submitting ? "Registrando…" : "Registrar solicitud"}</button>
        </form>

        <section className="privacy-request-history" aria-labelledby="privacy-history-title">
          <h3 id="privacy-history-title">Mis solicitudes</h3>
          {loading ? <p role="status">Cargando solicitudes…</p> : requests.length === 0 ? <p>Aún no tienes solicitudes registradas.</p> : (
            <div className="privacy-request-list">
              {requests.map((request) => (
                <article key={request.id}>
                  <div><strong>{REQUEST_TYPES.find(([value]) => value === request.requestType)?.[1] || request.requestType}</strong><span data-status={request.status}>{STATUS_LABELS[request.status] || request.status}</span></div>
                  <p>{request.details}</p>
                  <small>Fecha límite: {formatDate(request.dueAt)}</small>
                  {request.resolution && <p className="privacy-request-resolution"><b>Respuesta:</b> {request.resolution}</p>}
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </div>,
    document.body,
  );
}

function formatDate(value) {
  if (!value) return "Pendiente";
  return new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeZone: "America/Guayaquil" }).format(new Date(value));
}
