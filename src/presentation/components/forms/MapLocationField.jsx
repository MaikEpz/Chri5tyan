import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { googleMapsUrl, normalizeMapLocation } from "../../../domain/catalog/locationMap.js";
import { FormField } from "./FormField.jsx";
import { Notice } from "../ui/Notice.jsx";

const CUENCA = Object.freeze({ latitude: -2.9001, longitude: -79.0059 });

function precisePoint(position) {
  return {
    latitude: Number(Number(position.lat ?? position.latitude).toFixed(7)),
    longitude: Number(Number(position.lng ?? position.longitude).toFixed(7)),
    placeId: null,
  };
}

export function MapLocationField({ address, disabled = false, onAddressChange, onChange, resolveMapLink, value }) {
  const mapHost = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const stagePoint = useRef(null);
  const initialPoint = useRef(normalizeMapLocation(value));
  const [status, setStatus] = useState("loading");
  const [pendingPoint, setPendingPoint] = useState(initialPoint.current);
  const [dirty, setDirty] = useState(false);
  const [mapLink, setMapLink] = useState("");
  const [resolvingLink, setResolvingLink] = useState(false);
  const [mapError, setMapError] = useState("");
  const googleMapsHref = googleMapsUrl(pendingPoint || value);

  useEffect(() => {
    if (!mapHost.current) return undefined;
    try {
      const start = initialPoint.current || CUENCA;
      map.current = L.map(mapHost.current, {
        center: [start.latitude, start.longitude], zoom: initialPoint.current ? 16 : 12,
        dragging: !disabled, scrollWheelZoom: !disabled, doubleClickZoom: !disabled,
        boxZoom: !disabled, keyboard: !disabled, tap: !disabled, zoomControl: !disabled,
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map.current);

      stagePoint.current = (position, moveView = false, markDirty = true) => {
        const point = precisePoint(position);
        if (!marker.current) {
          marker.current = L.marker([point.latitude, point.longitude], {
            draggable: !disabled, title: "Ubicación de la locación", alt: "Ubicación de la locación",
          }).addTo(map.current);
          marker.current.on("dragend", () => stagePoint.current(marker.current.getLatLng()));
        } else marker.current.setLatLng([point.latitude, point.longitude]);
        if (moveView) map.current.setView([point.latitude, point.longitude], 16);
        setPendingPoint(point);
        setDirty(markDirty);
        setMapError("");
      };

      if (initialPoint.current) stagePoint.current(start, false, false);
      if (!disabled) map.current.on("click", (event) => stagePoint.current(event.latlng));
      setStatus("ready");
    } catch {
      setStatus("error");
    }
    return () => {
      map.current?.remove();
      map.current = null;
      marker.current = null;
      stagePoint.current = null;
    };
  }, [disabled]);

  const clearPoint = () => {
    onChange(null);
    setPendingPoint(null);
    setDirty(false);
    marker.current?.remove();
    marker.current = null;
  };

  const handleAddressChange = (event) => {
    onAddressChange(event.target.value);
    clearPoint();
  };

  const useCurrentLocation = () => {
    setMapError("");
    if (!navigator.geolocation) {
      setMapError("Tu navegador no permite obtener la ubicación actual.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => stagePoint.current?.({ latitude: coords.latitude, longitude: coords.longitude }, true),
      () => setMapError("No pudimos obtener tu ubicación. Revisa el permiso del navegador."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const locateLink = async () => {
    if (!mapLink.trim()) {
      setMapError("Pega primero un enlace de Google Maps.");
      return;
    }
    setResolvingLink(true);
    setMapError("");
    try {
      const point = normalizeMapLocation(await resolveMapLink(mapLink.trim()));
      if (!point) throw new Error("El enlace no contiene una ubicación válida.");
      stagePoint.current?.(point, true);
    } catch (error) {
      setMapError(error?.message || "No se pudo leer el enlace de Google Maps.");
    } finally {
      setResolvingLink(false);
    }
  };

  const savePoint = () => {
    if (!pendingPoint) {
      setMapError("Selecciona primero un punto en el mapa.");
      return;
    }
    onChange(pendingPoint);
    setDirty(false);
    setMapError("");
  };

  return (
    <div className="grid gap-4 sm:col-span-12">
      <FormField density="compact" label="Dirección" name="address" maxLength={250} required value={address} disabled={disabled} onChange={handleAddressChange} />
      <div className="grid gap-3 rounded-xl border border-white/10 bg-black/15 p-4">
        <div className="grid gap-1">
          <strong className="text-sm text-white/80">Ubicación en el mapa</strong>
          <small className="text-chris-muted">Pega un enlace de Google Maps o marca el punto directamente. Luego confirma con “Guardar ubicación”.</small>
        </div>
        {!disabled && (
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <FormField density="compact" label="Enlace de Google Maps" name="mapLink" type="url" placeholder="https://maps.app.goo.gl/…" value={mapLink} onChange={(event) => setMapLink(event.target.value)} />
            <button type="button" className="secondary-action self-end" onClick={locateLink} disabled={resolvingLink || status !== "ready"}>
              {resolvingLink ? "Ubicando…" : "Ubicar enlace"}
            </button>
          </div>
        )}
        <div ref={mapHost} className="h-72 overflow-hidden rounded-xl bg-white/5" role="application" aria-label="Mapa para seleccionar la ubicación" />
        {!disabled && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="secondary-action" onClick={useCurrentLocation} disabled={status !== "ready"}>Usar mi ubicación</button>
            <button type="button" className="primary-action" onClick={savePoint} disabled={!pendingPoint || !dirty}>Guardar ubicación</button>
            {googleMapsHref && (
              <a className="secondary-action" href={googleMapsHref} target="_blank" rel="noopener noreferrer">
                Ver en Google Maps ↗
              </a>
            )}
            {(pendingPoint || value) && <button type="button" className="secondary-action" onClick={clearPoint}>Quitar ubicación</button>}
          </div>
        )}
        {status === "loading" && <small className="text-chris-muted">Cargando mapa…</small>}
        {status === "error" && <Notice tone="danger">No se pudo cargar el mapa. La dirección manual sigue disponible.</Notice>}
        {mapError && <Notice tone="danger">{mapError}</Notice>}
        {dirty && <small className="text-amber-300">El marcador cambió. Pulsa “Guardar ubicación” para confirmarlo.</small>}
        {value && !dirty && <small className="text-emerald-300">Ubicación guardada en el formulario.</small>}
        <small className="text-chris-muted">Mapa de OpenStreetMap; no requiere una clave API.</small>
      </div>
    </div>
  );
}
