import { LocationProductionFields } from "../../components/forms/LocationProductionFields.jsx";
import { normalizeLocationProduction } from "../../../domain/catalog/locationProduction.js";
import { useCallback, useEffect, useState } from "react";
import { Notice } from "../../components/ui/Notice.jsx";
import { SelectField } from "../../components/ui/SelectField.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { CatalogGrid } from "../../components/catalog/CatalogGrid.jsx";
import { SearchPanel } from "../../components/catalog/SearchPanel.jsx";
import { CatalogLoadState, useCatalogPage } from "../../components/catalog/useCatalogPage.jsx";
import { FormField } from "../../components/forms/FormField.jsx";
import { ImageField } from "../../components/forms/ImageField.jsx";
import { RegistrationForm } from "../../components/forms/RegistrationForm.jsx";
import { Tabs } from "../../components/layout/Tabs.jsx";
import { ViewIntro } from "../../components/layout/ViewIntro.jsx";
import { useHeroRecords } from "../../components/hero/HeroContext.js";
import { AuthenticationRequired } from "../../components/ui/AuthenticationRequired.jsx";
import { LOCATION_FIELD_LABELS, locationRequestErrors, validateLocationData } from "./locationValidation.js";
import { requestErrorMessage } from "../../components/forms/requestErrorMessage.js";
import { OwnedRecordsView } from "../../components/catalog/OwnedRecordsView.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { PhotoPreview } from "../../components/forms/PhotoPreview.jsx";
import { LocationDetailDialog } from "../../components/catalog/LocationDetailDialog.jsx";

import { LocationRatesFields } from "../../components/forms/LocationRatesFields.jsx";
import { LOCATION_RATE_OPTIONS, numericLocationRates } from "../../../domain/catalog/locationRates.js";
import { LocationAvailabilityFields } from "../../components/forms/LocationAvailabilityFields.jsx";
import { emptyLocationAvailability, LOCATION_WEEKDAYS, normalizeLocationAvailability } from "../../../domain/catalog/locationAvailability.js";
import { normalizeMapLocation } from "../../../domain/catalog/locationMap.js";
import { MapLocationField } from "../../components/forms/MapLocationField.jsx";
import { CheckboxField } from "../../components/ui/CheckboxField.jsx";

export function LocationsView({ initialRecord = null, onCloseEdit = null, ...props }) {
  return (
    <LocationsWorkspace
      key={initialRecord ? `edit-${initialRecord.id}` : (props.user?.id || "guest")}
      initialRecord={initialRecord}
      onCloseEdit={onCloseEdit}
      {...props}
    />
  );
}

function LocationsWorkspace({
  catalogService,
  runProtected,
  user = null,
  initialRecord = null,
  onCloseEdit = null,
}) {
  const [mode, setMode] = useState(initialRecord ? "register" : "search");
  const [query, setQuery] = useState("");
  const [searchProvinceId, setSearchProvinceId] = useState("");
  const [searchCityId, setSearchCityId] = useState("");
  const [availableDay, setAvailableDay] = useState("");
  const [availableFrom, setAvailableFrom] = useState("");
  const [availableTo, setAvailableTo] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [rateUnit, setRateUnit] = useState("");
  const [rates, setRates] = useState(() => initialRecord?.rates || {});
  const [productionDetails, setProductionDetails] = useState(() => ({
    productionFeatures: initialRecord?.productionFeatures,
    restrictions: initialRecord?.restrictions,
  }));
  const [weeklyAvailability, setWeeklyAvailability] = useState(() => normalizeLocationAvailability(initialRecord?.availability));
  const [address, setAddress] = useState(() => initialRecord?.address || "");
  const [mapLocation, setMapLocation] = useState(() => normalizeMapLocation(initialRecord?.mapLocation));

  const [formKey, setFormKey] = useState(0);
  const [formProvinceId, setFormProvinceId] = useState(() => initialRecord?.provinceId || "");
  const [formCityId, setFormCityId] = useState(() => initialRecord?.cityId || "");
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [provinces, setProvinces] = useState([]);
  const [searchCities, setSearchCities] = useState([]);
  const [formCities, setFormCities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState(() => initialRecord?.category?.id || initialRecord?.categories?.[0]?.id || "");
  const [fieldErrors, setFieldErrors] = useState({});
  const [categoryError, setCategoryError] = useState("");
  const [editing, setEditing] = useState(initialRecord);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [myRevision, setMyRevision] = useState(0);
  const requestMine = useCallback((page, signal) => catalogService.listMyLocations({
    page, size: 12, sort: "createdAt,desc",
  }, signal), [catalogService, myRevision]);

  const openForm = (record = null) => {
    setEditing(record);
    setRates(record?.rates || {});
    setProductionDetails({ productionFeatures: record?.productionFeatures, restrictions: record?.restrictions });
    setWeeklyAvailability(normalizeLocationAvailability(record?.availability));
    setAddress(record?.address || "");
    setMapLocation(normalizeMapLocation(record?.mapLocation));
    setFormProvinceId(record?.provinceId || "");
    setFormCityId(record?.cityId || "");
    setCategoryId(record?.category?.id || record?.categories?.[0]?.id || "");
    setImages([]);
    setFieldErrors({});
    setError("");
    setMessage("");
    setFormKey((value) => value + 1);
    setMode("register");
  };

  useEffect(() => {
    const controller = new AbortController();
    setCategories([]);
    setCategoryError("");
    void Promise.resolve().then(() => catalogService.getManagedCatalogs(controller.signal))
      .then((result) => {
        if (!controller.signal.aborted) {
          if (!Array.isArray(result.locationCategories)) throw new Error("El servidor no ofrece los tipos de locación. Actualiza el backend.");
          setCategories(result.locationCategories.filter((item) => item.active !== false));
        }
      })
      .catch((loadError) => {
        if (!controller.signal.aborted) setCategoryError(requestErrorMessage(loadError, "No se pudieron cargar los tipos de locación."));
      });
    return () => controller.abort();
  }, [catalogService]);

  const requestAuthentication = useCallback(() => {
    void runProtected(() => undefined).catch(() => undefined);
  }, [runProtected]);

  const handleModeChange = (nextMode) => {
    if (busy) return;
    if (nextMode === "register") openForm();
    setMode(nextMode);
    if (nextMode !== "search" && !user) requestAuthentication();
  };

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve(catalogService.getProvinces(controller.signal))
      .then((records) => {
        if (!controller.signal.aborted) setProvinces(records);
      })
      .catch((loadError) => {
        if (loadError?.name !== "AbortError") {
          setError(loadError?.message || "No se pudieron cargar las provincias.");
        }
      });
    return () => controller.abort();
  }, [catalogService]);

  useEffect(() => {
    if (!searchProvinceId) {
      setSearchCities([]);
      return undefined;
    }
    const controller = new AbortController();
    void Promise.resolve(catalogService.getCities(searchProvinceId, controller.signal))
      .then((records) => {
        if (!controller.signal.aborted) setSearchCities(records);
      })
      .catch((loadError) => {
        if (loadError?.name !== "AbortError") setSearchCities([]);
      });
    return () => controller.abort();
  }, [catalogService, searchProvinceId]);

  useEffect(() => {
    if (!formProvinceId) {
      setFormCities([]);
      return undefined;
    }
    const controller = new AbortController();
    void Promise.resolve(catalogService.getCities(formProvinceId, controller.signal))
      .then((records) => {
        if (!controller.signal.aborted) setFormCities(records);
      })
      .catch((loadError) => {
        if (loadError?.name !== "AbortError") {
          setFormCities([]);
          setError(requestErrorMessage(loadError, "No se pudieron cargar las ciudades."));
        }
      });
    return () => controller.abort();
  }, [catalogService, formProvinceId]);

  const handleSearchProvinceChange = (event) => {
    setSearchProvinceId(event.target.value);
    setSearchCityId("");
  };

  const handleFormProvinceChange = (event) => {
    setFormProvinceId(event.target.value);
    setFormCityId("");
  };

  const request = useCallback(
    (page, signal) => catalogService.listLocations({
      q: query.trim(),
      provinceId: searchProvinceId || undefined,
      cityId: searchCityId || undefined,
      availableDay: availableDay || undefined,
      availableFrom: availableDay && availableFrom && availableTo && availableFrom < availableTo ? availableFrom : undefined,
      availableTo: availableDay && availableFrom && availableTo && availableFrom < availableTo ? availableTo : undefined,
      maxBudget: rateUnit ? maxBudget || undefined : undefined,
      rateUnit: rateUnit || undefined,
      page,
      size: 12,
      sort: "createdAt,desc",
    }, signal),
    [availableDay, availableFrom, availableTo, catalogService, maxBudget, rateUnit, query, searchCityId, searchProvinceId],
  );
  const catalog = useCatalogPage(request);
  useHeroRecords(catalog.records, setSelectedLocation);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);

    const payload = {
      name: values.get("name"),
      address,
      mapLocation,
      cityId: formCityId,
      availability: weeklyAvailability,
      description: values.get("description"),
      rates,
      ...productionDetails,
      categoryId,
      publicationAuthorized: values.has("publicationAuthorized"),
      mediaAndLocationRightsConfirmed: values.has("mediaAndLocationRightsConfirmed"),
    };

    setBusy(true);
    setError("");
    setMessage("");
    setFieldErrors({});
    try {
      const invalid = validateLocationData(payload, {
        categories, currentCategory: editing?.category || editing?.categories?.[0] || null, cities: availableFormCities, images,
        creating: !editing || !editing.media?.length,
      });
      if (Object.keys(invalid).length) {
        setFieldErrors(invalid);
        return;
      }
      const data = { ...payload, ...normalizeLocationProduction(productionDetails), rates: numericLocationRates(rates) };
      if (editing) {
        await runProtected(() => catalogService.updateLocation(editing.id, data, images));
        setMessage(user.role === "ADMIN" ? "Locación actualizada." : "Locación actualizada. Volvió a quedar pendiente de aprobación.");
      } else {
        await runProtected(() => catalogService.createLocation(data, images));
        setMessage("Locación enviada. Quedará visible cuando sea aprobada.");
      }
      form.reset();
      setRates({});
      setProductionDetails({});
      setWeeklyAvailability(emptyLocationAvailability());
      setAddress("");
      setMapLocation(null);
      setFormProvinceId("");
      setFormCityId("");
      setImages([]);
      setCategoryId("");
      setFormKey((value) => value + 1);
      setMyRevision((value) => value + 1);
      if (onCloseEdit) {
        onCloseEdit();
        return;
      }
      if (editing) { setEditing(null); setMode("mine"); }
    } catch (submitError) {
      if (submitError?.code !== "AUTH_CANCELLED") {
        setError(submitError?.message || "No se pudo enviar la locación.");
        setFieldErrors(locationRequestErrors(submitError));
      }
    } finally {
      setBusy(false);
    }
  };

  const searchProvinceOptions = [
    ["", "Todas las provincias"],
    ...provinces.map((prov) => [prov.id, prov.name]),
  ];

  const searchCityOptions = [
    ["", "Todas las ciudades"],
    ...searchCities.map((city) => [city.id, city.name]),
  ];

  const availableProvinces = editing?.provinceId && !provinces.some((item) => item.id === editing.provinceId)
    ? [...provinces, { id: editing.provinceId, name: editing.provinceName }] : provinces;
  const availableFormCities = editing?.cityId && formProvinceId === editing.provinceId && !formCities.some((item) => item.id === editing.cityId)
    ? [...formCities, { id: editing.cityId, name: editing.cityName }] : formCities;
  const currentCategory = editing?.category || editing?.categories?.[0] || null;
  const formCategories = currentCategory && !categories.some((option) => option.id === currentCategory.id)
    ? [...categories, currentCategory] : categories;
  const formCategoryOptions = [
    ["", "Selecciona un tipo de locación"],
    ...formCategories.map((category) => [category.id, `${category.name}${category.active === false ? " (inactiva)" : ""}`]),
  ];
  const formProvinceOptions = [
    ["", "Selecciona una provincia"],
    ...availableProvinces.map((prov) => [prov.id, prov.name]),
  ];

  const formCityOptions = [
    ["", formProvinceId ? "Selecciona una ciudad" : "Primero selecciona una provincia"],
    ...availableFormCities.map((city) => [city.id, city.name]),
  ];

  return (
    <div className="workspace-view">
      <ViewIntro
        compact
        eyebrow="Locaciones"
        title="Espacios para cada historia"
        copy="Busca espacios disponibles o registra una nueva locación."
      />
      <Tabs
        items={[["search", "Buscar locaciones"], ["mine", "Mis locaciones"]]}
        label="Opciones de locaciones"
        onChange={handleModeChange}
        value={mode === "register" ? "mine" : mode}
        mobileMenu
      />
      {mode === "search" ? (
        <SearchPanel
          filters={[]}
          activeFilterCount={[
            searchProvinceId,
            searchCityId,
            availableDay,
            availableFrom,
            availableTo,
            maxBudget,
            rateUnit,
          ].filter(Boolean).length}
          filterContent={(
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <SelectField label="Provincia" value={searchProvinceId} onChange={handleSearchProvinceChange}>
                  {searchProvinceOptions.map(([val, label]) => (
                    <option key={val} value={val}>{label}</option>
                  ))}
              </SelectField>
              <SelectField label="Ciudad" disabled={!searchProvinceId} value={searchCityId} onChange={(event) => setSearchCityId(event.target.value)}>
                  {searchCityOptions.map(([val, label]) => (
                    <option key={val} value={val}>{label}</option>
                  ))}
              </SelectField>
              <SelectField label="Día disponible" value={availableDay} onChange={(event) => { setAvailableDay(event.target.value); setAvailableFrom(""); setAvailableTo(""); }}>
                <option value="">Cualquier día</option>
                {LOCATION_WEEKDAYS.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
              </SelectField>
              <TextField label="Disponible desde" type="time" disabled={!availableDay} onChange={(event) => setAvailableFrom(event.target.value)} value={availableFrom} />
              <TextField label="Disponible hasta" type="time" disabled={!availableDay || !availableFrom} min={availableFrom || undefined} onChange={(event) => setAvailableTo(event.target.value)} value={availableTo} />
              {availableDay && ((availableFrom && !availableTo) || (availableTo && !availableFrom) || (availableFrom && availableTo && availableFrom >= availableTo))
                && <small className="text-chris-danger sm:col-span-2 xl:col-span-4">Indica un intervalo válido; la hora final debe ser posterior a la inicial.</small>}
              <SelectField aria-label="Modalidad de tarifa" label="Modalidad de tarifa" value={rateUnit} onChange={(event) => { setRateUnit(event.target.value); setMaxBudget(""); }}><option value="">Todas</option>{LOCATION_RATE_OPTIONS.map(({ unit, label }) => <option key={unit} value={unit}>Por {label}</option>)}</SelectField>
              <TextField aria-label="Presupuesto máximo" disabled={!rateUnit} label="Presupuesto máximo" min="0" max="9999999999.99" step="0.01" onChange={(event) => setMaxBudget(event.target.value)} type="number" value={maxBudget} />
            </div>
          )}
          onQueryChange={setQuery}
          placeholder="Buscar por nombre o ubicación"
          query={query}
        >
          <CatalogGrid
            emptyMessage="No encontramos locaciones con esa búsqueda."
            records={catalog.records}
            error={catalog.error}
            loading={catalog.loading}
            loadingMore={catalog.loadingMore}
            onViewDetails={setSelectedLocation}
          />
          <CatalogLoadState {...catalog} onLoadMore={catalog.loadMore} />
        </SearchPanel>
      ) : !user ? (
        <AuthenticationRequired
          description="Accede a tu cuenta para consultar, registrar o editar tus espacios."
          title="Inicia sesión para gestionar tus locaciones"
          onLogin={requestAuthentication}
        />
      ) : mode === "mine" ? (
        <OwnedRecordsView title="Mis locaciones" description="Administra todos tus espacios desde un solo lugar. Puedes registrar tantas locaciones como necesites."
          createLabel="Nueva locación" emptyMessage="Aún no tienes locaciones registradas"
          request={requestMine} onCreate={() => openForm()} onEdit={openForm} message={message} />
      ) : (
        <>
        <header className="mb-4 flex items-end justify-between gap-3">
          <div className="grid max-w-2xl gap-1">
            <span className="text-xs font-semibold tracking-[0.14em] text-white/35 uppercase">{editing ? "Edición de locación" : "Nuevo espacio"}</span>
            <h2 className="m-0 text-2xl font-semibold tracking-tight">{editing ? editing.name : "Registrar locación"}</h2>
            <p className="m-0 text-sm leading-relaxed text-chris-muted">{editing ? "Actualiza la información necesaria; tus otras locaciones no se modificarán." : "Completa cada sección para enviar el espacio a revisión."}</p>
          </div>
          <Button size="compact" variant="secondary" disabled={busy} onClick={onCloseEdit ? onCloseEdit : () => setMode("mine")}>
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v14H4zM8 9h8m-8 4h5" /></svg>
            <span className="hidden sm:inline">{onCloseEdit ? "Volver a moderación" : "Mis locaciones"}</span><span className="sr-only sm:hidden">{onCloseEdit ? "Volver" : "Ver mis locaciones"}</span>
          </Button>
        </header>
        <RegistrationForm
          key={formKey}
          busy={busy}
          busyLabel="Optimizando fotos y enviando…"
          error={error}
          validationErrors={fieldErrors}
          fieldLabels={LOCATION_FIELD_LABELS}
          noValidate
          message={message}
          onSubmit={handleSubmit}
          submitLabel={editing ? "Guardar cambios" : "Enviar registro"}
        >
          <LocationFormSection index="01" title="Datos del espacio" description="Identifica la locación y explica brevemente qué ofrece.">
            <FormField className="sm:col-span-7" density="compact" label="Nombre de la locación" name="name" maxLength={140} defaultValue={editing?.name} required />
            <div className="grid gap-2 sm:col-span-5">
              {categoryError && <Notice role="alert" tone="danger">{categoryError}</Notice>}
              {!categoryError && categories.length === 0 && <small>No hay tipos de locación disponibles todavía.</small>}
              <FormField density="compact" label="Tipo de locación" name="categoryId" options={formCategoryOptions} value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required />
            </div>
            <FormField className="sm:col-span-12" controlClassName="min-h-32" density="compact" label="Descripción" name="description" maxLength={4000} defaultValue={editing?.description} required textarea />
          </LocationFormSection>
          <LocationFormSection index="02" title="Ubicación" description="Datos necesarios para encontrar y evaluar el espacio.">
            <FormField className="sm:col-span-4" density="compact" label="Provincia" name="provinceId" onChange={handleFormProvinceChange} options={formProvinceOptions} required value={formProvinceId} />
            <FormField className="sm:col-span-4" density="compact" disabled={!formProvinceId} label="Ciudad" name="cityId" onChange={(event) => setFormCityId(event.target.value)} options={formCityOptions} required value={formCityId} />
            <MapLocationField
              address={address}
              value={mapLocation}
              resolveMapLink={(url) => runProtected(() => catalogService.resolveLocationMapLink(url))}
              disabled={busy}
              onAddressChange={setAddress}
              onChange={setMapLocation}
            />
          </LocationFormSection>
          <LocationFormSection index="03" title="Producción y restricciones" description="Ayuda al equipo a saber qué necesita confirmar antes del rodaje.">
            <LocationProductionFields details={productionDetails} onChange={setProductionDetails} disabled={busy} />
          </LocationFormSection>
          <LocationFormSection index="04" title="Tarifas" description="Activa únicamente las modalidades que ofreces y añade valores referenciales.">
            {editing?.hourlyBudget != null && !Object.values(editing.rates || {}).some(Boolean) && <Notice className="col-span-full">La tarifa anterior era por hora. Selecciona las nuevas modalidades sin convertir automáticamente el importe anterior.</Notice>}
            <LocationRatesFields rates={rates} onChange={setRates} errors={fieldErrors} disabled={busy} />
          </LocationFormSection>
          <LocationFormSection index="05" title="Disponibilidad" description="Define cuándo podría utilizarse el espacio; los detalles finales se confirmarán antes de contratar.">
            <LocationAvailabilityFields availability={weeklyAvailability} onChange={setWeeklyAvailability} disabled={busy} />
          </LocationFormSection>
          <LocationFormSection index="06" title="Galería" description="Añade entre una y cinco imágenes claras que representen fielmente la locación.">
            {editing?.media?.length > 0 && (
              <section className="grid gap-3 rounded-xl bg-black/15 p-4 sm:col-span-5" aria-label="Fotos actuales">
                <strong className="text-sm font-medium text-white/80">Fotos actuales</strong>
                <div className="flex flex-wrap gap-3">{editing.media.map((photo, index) => <PhotoPreview key={photo.id} src={photo.url} label={`Foto actual ${index + 1}`} />)}</div>
                <p className="m-0 text-xs leading-relaxed text-chris-muted">Se conservarán si no eliges fotos nuevas. Una nueva selección reemplazará la galería completa.</p>
              </section>
            )}
            <div className={`rounded-xl bg-black/15 p-4 ${editing?.media?.length ? "sm:col-span-7" : "sm:col-span-12"}`}>
              <ImageField files={images} hint={editing?.media?.length ? "Opcional: reemplaza con 1 a 5 fotos." : "Requerido: de 1 a 5 fotos."} name="images" maxFiles={5} label="Imágenes de la locación" onFilesChange={setImages} />
            </div>
          </LocationFormSection>
          <LocationFormSection index="07" title="Autorización de publicación" description="Confirma el alcance público de la ficha antes de enviarla.">
            <CheckboxField className="sm:col-span-12" name="publicationAuthorized" required>
              Autorizo la publicación de la ficha, incluida la dirección, el punto de mapa, las imágenes, disponibilidad, tarifas, características y restricciones.
            </CheckboxField>
            <CheckboxField className="sm:col-span-12" name="mediaAndLocationRightsConfirmed" required>
              Confirmo que tengo derechos o autorización suficiente sobre el espacio y sus imágenes, y que no incluyo información privada innecesaria de terceros.
            </CheckboxField>
            <small className="text-chris-subtle sm:col-span-12">La autorización se limita al catálogo, portafolio y cotizaciones de Chri5tyan y puede revocarse para usos futuros.</small>
          </LocationFormSection>
          <Notice className="col-span-full"><strong className="mr-2">Antes de enviar</strong>{editing && user.role === "ADMIN" ? "Los cambios administrativos conservan el estado de publicación actual." : "La locación quedará pendiente de aprobación."}</Notice>
        </RegistrationForm>
        </>
      )}
      {selectedLocation && <LocationDetailDialog catalogService={catalogService} record={selectedLocation} onClose={() => setSelectedLocation(null)} />}
    </div>
  );
}

function LocationFormSection({ children, description, index, title }) {
  const titleId = `location-form-section-${index}`;
  return (
    <section aria-labelledby={titleId} className="col-span-full grid min-w-0 gap-3.5 bg-[linear-gradient(90deg,rgba(255,255,255,0.055),rgba(255,255,255,0.015)_72%,transparent)] px-[clamp(0.75rem,2.5vw,1.75rem)] py-[clamp(0.9rem,2.5vw,1.75rem)] sm:gap-5">
      <header className="grid grid-cols-[1.8rem_minmax(0,1fr)] gap-2 border-b border-white/10 pb-3 sm:grid-cols-[2.5rem_minmax(0,1fr)] sm:pb-4">
        <span className="text-xs font-semibold tracking-[0.16em] text-white/35">{index}</span>
        <div className="grid gap-1">
          <h3 id={titleId} className="m-0 text-base font-semibold text-white sm:text-lg">{title}</h3>
          <p className="m-0 max-w-3xl text-xs leading-relaxed text-chris-subtle sm:text-sm">{description}</p>
        </div>
      </header>
      <div className="grid min-w-0 items-start gap-x-4 gap-y-3.5 sm:grid-cols-12 sm:gap-y-5">{children}</div>
    </section>
  );
}
