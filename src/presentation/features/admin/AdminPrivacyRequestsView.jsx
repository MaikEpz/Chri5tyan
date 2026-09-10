import { useEffect, useState } from "react";
import { ViewIntro } from "../../components/layout/ViewIntro.jsx";

const STATUS_OPTIONS = Object.freeze([
  ["", "Todas"],
  ["RECEIVED", "Recibida; verificar identidad"],
  ["IDENTITY_VERIFIED", "Identidad verificada"],
  ["IN_PROGRESS", "En gestión"],
  ["NEEDS_INFORMATION", "Necesita información"],
  ["COMPLETED", "Completada"],
  ["REJECTED", "Rechazada"],
]);

const TYPE_LABELS = Object.freeze({
  ACCESS: "Acceso", RECTIFICATION: "Corrección", DELETION: "Eliminación",
  OBJECTION: "Oposición", RESTRICTION: "Limitación", PORTABILITY: "Portabilidad",
  REVOCATION: "Revocación",
});

const EMPTY_MANUAL_REQUEST = Object.freeze({
  requesterName: "", requesterEmail: "", requestType: "ACCESS", details: "",
});

export function AdminPrivacyRequestsView({ catalogService }) {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [edits, setEdits] = useState({});
  const [manualRequest, setManualRequest] = useState(EMPTY_MANUAL_REQUEST);
  const [creating, setCreating] = useState(false);

  const load = async (signal) => {
    setLoading(true);
    setError("");
    try {
      const page = await catalogService.listPrivacyRequestsAdmin({
        page: 0, size: 100, sort: "dueAt,asc", ...(filter ? { status: filter } : {}),
      }, signal);
      setRequests(page?.content || []);
    } catch (requestError) {
      if (requestError?.name !== "AbortError") setError(requestError?.message || "No se pudo cargar la cola de privacidad.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [filter]);

  const update = async (request) => {
    const edit = edits[request.id] || { status: request.status, resolution: request.resolution || "" };
    setError("");
    try {
      const updated = await catalogService.updatePrivacyRequestStatus(request.id, edit);
      setRequests((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (requestError) {
      setError(requestError?.message || "No se pudo actualizar la solicitud.");
    }
  };

  const createManual = async (event) => {
    event.preventDefault();
    setCreating(true);
    setError("");
    try {
      const created = await catalogService.createPrivacyRequestManual({
        ...manualRequest,
        requesterName: manualRequest.requesterName.trim(),
        requesterEmail: manualRequest.requesterEmail.trim(),
        details: manualRequest.details.trim(),
      });
      setRequests((current) => [created, ...current]);
      setManualRequest(EMPTY_MANUAL_REQUEST);
    } catch (requestError) {
      setError(requestError?.message || "No se pudo registrar la solicitud externa.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="workspace-view admin-privacy-view">
      <ViewIntro eyebrow="Privacidad" title="Solicitudes de derechos" copy="Gestiona cada petición antes de su fecha límite y registra una resolución verificable." />
      <form className="admin-privacy-manual" onSubmit={createManual}>
        <h3>Registrar solicitud recibida por correo</h3>
        <p>Quedará pendiente de verificar la identidad del solicitante.</p>
        <div>
          <label>Nombre del solicitante<input required maxLength="120" value={manualRequest.requesterName} onChange={(event) => setManualRequest((current) => ({ ...current, requesterName: event.target.value }))} /></label>
          <label>Correo del solicitante<input required type="email" maxLength="190" value={manualRequest.requesterEmail} onChange={(event) => setManualRequest((current) => ({ ...current, requesterEmail: event.target.value }))} /></label>
          <label>Derecho solicitado<select value={manualRequest.requestType} onChange={(event) => setManualRequest((current) => ({ ...current, requestType: event.target.value }))}>{Object.entries(TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div>
        <label>Detalle de la solicitud<textarea required rows="3" maxLength="2000" value={manualRequest.details} onChange={(event) => setManualRequest((current) => ({ ...current, details: event.target.value }))} /></label>
        <button type="submit" disabled={creating}>{creating ? "Registrando…" : "Registrar solicitud externa"}</button>
      </form>
      <label className="admin-privacy-filter">Estado<select aria-label="Filtrar solicitudes por estado" value={filter} onChange={(event) => setFilter(event.target.value)}>{STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      {error && <p className="privacy-request-error" role="alert">{error}</p>}
      {loading ? <p role="status">Cargando solicitudes…</p> : requests.length === 0 ? <p>No hay solicitudes para este filtro.</p> : (
        <div className="admin-privacy-list">
          {requests.map((request) => {
            const edit = edits[request.id] || { status: request.status, resolution: request.resolution || "" };
            return (
              <article key={request.id}>
                <header><div><small>{TYPE_LABELS[request.requestType] || request.requestType}</small><strong>{request.requesterName}</strong><span>{request.requesterEmail}</span></div><time dateTime={request.dueAt}>Límite: {formatDate(request.dueAt)}</time></header>
                <p>{request.details}</p>
                <div className="admin-privacy-resolution">
                  <label>Estado de solicitud<select value={edit.status} disabled={request.status === "COMPLETED" || request.status === "REJECTED"} onChange={(event) => setEdits((current) => ({ ...current, [request.id]: { ...edit, status: event.target.value } }))}>{STATUS_OPTIONS.filter(([value]) => value).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                  <label>Información solicitada o resolución<textarea rows="3" maxLength="4000" disabled={request.status === "COMPLETED" || request.status === "REJECTED"} value={edit.resolution} onChange={(event) => setEdits((current) => ({ ...current, [request.id]: { ...edit, resolution: event.target.value } }))} /></label>
                  <button type="button" disabled={request.status === "COMPLETED" || request.status === "REJECTED"} onClick={() => update(request)}>Guardar gestión</button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function formatDate(value) {
  return new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeZone: "America/Guayaquil" }).format(new Date(value));
}
