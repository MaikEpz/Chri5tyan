import { useCallback, useEffect, useRef, useState } from "react";
import { OwnedRecordsView } from "../../components/catalog/OwnedRecordsView.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Notice } from "../../components/ui/Notice.jsx";
import { SelectField } from "../../components/ui/SelectField.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { CatalogGrid } from "../../components/catalog/CatalogGrid.jsx";
import { ImageSlotsField } from "../../components/forms/ImageSlotsField.jsx";
import { SearchPanel } from "../../components/catalog/SearchPanel.jsx";
import { CatalogLoadState, useCatalogPage } from "../../components/catalog/useCatalogPage.jsx";
import { FormField } from "../../components/forms/FormField.jsx";
import { ImageField } from "../../components/forms/ImageField.jsx";
import { validateImageFile } from "../../../domain/media/imageUploadPolicy.js";
import { buildCastingSubmissionCommand, validateCastingData } from "../../../application/catalog/castingSubmission.js";
import { RegistrationForm } from "../../components/forms/RegistrationForm.jsx";
import { AuthenticationRequired } from "../../components/ui/AuthenticationRequired.jsx";
import { Tabs } from "../../components/layout/Tabs.jsx";
import { ViewIntro } from "../../components/layout/ViewIntro.jsx";
import { LoadingSkeletons } from "../../components/ui/LoadingSkeletons.jsx";
import { CheckboxField } from "../../components/ui/CheckboxField.jsx";
import { castingFieldLabels, normalizeCastingErrors } from "./castingValidation.js";
import { requestErrorMessage } from "../../components/forms/requestErrorMessage.js";
import { CastingDetailDialog } from "../../components/catalog/CastingDetailDialog.jsx";

const PROFILE_STATUS = Object.freeze({
  PENDING: ["Pendiente", "Tu perfil está esperando revisión administrativa."],
  APPROVED: ["Aprobado", "Tu perfil está publicado en el catálogo."],
  REJECTED: ["Rechazado", "Corrige la información indicada y vuelve a enviarlo."],
});

let socialLinkSequence = 0;

function socialLinkRow(link = {}) {
  socialLinkSequence += 1;
  return {
    key: link.id || `social-link-${socialLinkSequence}`,
    platform: link.platform || "",
    url: link.url || "",
  };
}

function includeCurrentOptions(options = [], current = []) {
  const currentList = Array.isArray(current) ? current : [current];
  const known = new Set(options.map((option) => option.id));
  return [...options, ...currentList.filter((option) => option?.id && !known.has(option.id))];
}

function VideoField({ file, onFileChange, onDurationChange }) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState("");
  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      onDurationChange?.(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file, onDurationChange]);
  return (
    <div className="col-span-full grid gap-3 rounded-xl border border-white/10 bg-black/15 p-4">
      <span className="text-sm font-semibold text-white">Reel / videobook <small className="font-normal text-chris-subtle">(opcional)</small></span>
      <small className="text-chris-subtle">MP4 · entre 10 y 30 segundos · entre 1 y 40 MB</small>
      <input
        ref={inputRef}
        aria-label="Seleccionar reel o videobook"
        name="reel"
        type="file"
        className="sr-only"
        tabIndex={-1}
        accept="video/mp4"
        onChange={(event) => {
          onFileChange?.(event.target.files?.[0] || null);
          event.target.value = "";
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant={file ? "secondary" : "primary"} onClick={() => inputRef.current?.click()}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" /><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></svg>
          {file ? "Cambiar archivo" : "Elegir archivo de video"}
        </Button>
        {!file && <small className="text-xs text-white/45">Selecciona un MP4 desde tu dispositivo.</small>}
      </div>
      {file && <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl bg-white/5 p-3 text-sm text-white/75"><span className="min-w-0 truncate" title={file.name}>{file.name}</span><Button size="compact" variant="danger" onClick={() => onFileChange?.(null)}>Eliminar video</Button></div>}
      {previewUrl && (
        <video
          className="max-h-72 w-full rounded-xl bg-black object-contain"
          controls
          preload="metadata"
          src={previewUrl}
          onLoadedMetadata={(event) => onDurationChange?.(event.currentTarget.duration)}
          onError={() => onDurationChange?.(Number.NaN)}
        />
      )}
    </div>
  );
}

function RateOption({ children, description, enabled, onToggle, title }) {
  return (
    <section className={`grid content-start gap-4 rounded-xl border p-4 transition-colors ${enabled ? "border-white/25 bg-white/7" : "border-white/10 bg-black/15"}`}>
      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span className="grid gap-1">
          <strong className="text-sm font-semibold text-white">{title}</strong>
          <small className="text-xs leading-relaxed text-chris-subtle">{description}</small>
        </span>
        <span className="relative inline-flex shrink-0">
          <input
            aria-label={title}
            name="rates"
            className="peer sr-only"
            checked={enabled}
            onChange={(event) => onToggle(event.target.checked)}
            type="checkbox"
          />
          <span className="h-6 w-11 rounded-full border border-white/15 bg-white/10 transition-colors after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white/55 after:transition-transform after:content-[''] peer-checked:border-white peer-checked:bg-white peer-checked:after:translate-x-5 peer-checked:after:bg-chris-black peer-focus-visible:ring-2 peer-focus-visible:ring-white/35 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-chris-panel" aria-hidden="true" />
        </span>
      </label>
      {enabled && children}
    </section>
  );
}

function NegotiableRate({ defaultChecked, label, name }) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/15 px-3.5 py-3 text-sm text-chris-muted transition-colors hover:border-white/20">
      <span>Precio negociable</span>
      <span className="relative inline-flex shrink-0">
        <input aria-label={label} className="peer sr-only" defaultChecked={defaultChecked} name={name} type="checkbox" />
        <span className="h-5 w-9 rounded-full border border-white/15 bg-white/10 transition-colors after:absolute after:left-1 after:top-1 after:h-3 after:w-3 after:rounded-full after:bg-white/55 after:transition-transform after:content-[''] peer-checked:border-white peer-checked:bg-white peer-checked:after:translate-x-4 peer-checked:after:bg-chris-black peer-focus-visible:ring-2 peer-focus-visible:ring-white/35 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-chris-panel" aria-hidden="true" />
      </span>
    </label>
  );
}

function CastingFormSection({ children, description, index, layout = "grid-cols-1 sm:grid-cols-2", title }) {
  return (
    <fieldset className="col-span-full m-0 grid min-w-0 gap-5 border-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.055),rgba(255,255,255,0.015)_72%,transparent)] px-[clamp(1rem,2.5vw,1.75rem)] py-[clamp(1.25rem,2.5vw,1.75rem)]">
      <legend className="sr-only">{title}</legend>
      <header className="grid gap-2 border-b border-white/10 pb-4 sm:grid-cols-[2.5rem_minmax(0,1fr)]">
        <span className="text-xs font-semibold tracking-[0.16em] text-white/35">{index}</span>
        <div className="grid gap-1">
          <h2 className="m-0 text-lg font-semibold text-white">{title}</h2>
          {description && <p className="m-0 max-w-3xl text-sm leading-relaxed text-chris-subtle">{description}</p>}
        </div>
      </header>
      <div className={`grid min-w-0 items-start gap-x-4 gap-y-5 ${layout}`}>
        {children}
      </div>
    </fieldset>
  );
}

function CastingPhotoIcon({ type }) {
  const commonProps = {
    "aria-hidden": "true",
    className: "size-10",
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: "1.5",
    viewBox: "0 0 48 48",
  };
  if (type === "full-body") {
    return <svg {...commonProps}><circle cx="24" cy="9" r="4" /><path d="M18 42l2-15-1-11c3-1.7 7-1.7 10 0l-1 11 2 15M19 17l-6 12M29 17l6 12M20 27h8" /><path d="M12 44h24" opacity=".45" /></svg>;
  }
  if (type === "profile") {
    return <svg {...commonProps}><path d="M29.5 10.5c-7-3.5-15.5 1.7-15.5 10.2 0 5.2 2.3 8.8 6.3 11.3v5.5M29.5 10.5c2.6 2.5 3.8 5.4 3.5 8.5l3 3-3.5 1.8-.8 4.7-5.7 1.7V38" /><path d="M13 42c3-4 7.2-6 12.7-6 4.6 0 8.4 2 10.8 6" /></svg>;
  }
  if (type === "gallery") {
    return <svg {...commonProps}><rect x="9" y="13" width="27" height="25" rx="3" /><path d="M14 13v-2a3 3 0 0 1 3-3h22a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3h-3" /><circle cx="29" cy="21" r="3" /><path d="m12 34 7.5-8 5.5 5 4-4 7 7" /></svg>;
  }
  return <svg {...commonProps}><path d="M8 17v-5a4 4 0 0 1 4-4h5M31 8h5a4 4 0 0 1 4 4v5M40 31v5a4 4 0 0 1-4 4h-5M17 40h-5a4 4 0 0 1-4-4v-5" /><circle cx="24" cy="19" r="6" /><path d="M13 38c1.2-7 5-11 11-11s9.8 4 11 11" /></svg>;
}

function CastingPhotoRequirement({ children, description, optional = false, type, title }) {
  return (
    <section className="grid min-w-0 content-start gap-3 rounded-2xl bg-white/[0.045] p-4">
      <header className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
        <span className="grid size-12 place-items-center rounded-xl bg-white/8 text-white/80">
          <CastingPhotoIcon type={type} />
        </span>
        <div className="grid content-center gap-1">
          <span className="w-fit rounded-full bg-white/8 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-white/55">{optional ? "Opcional" : "Obligatoria"}</span>
          <h3 className="m-0 text-base font-semibold text-white">{title}</h3>
        </div>
      </header>
      <p className="m-0 text-xs leading-relaxed text-chris-subtle">{description}</p>
      <div className="mt-auto pt-1">{children}</div>
    </section>
  );
}

export function CastingView({ initialProfile = null, onCloseEdit = null, ...props }) {
  return (
    <CastingWorkspace
      key={initialProfile ? `edit-${initialProfile.id}` : (props.user?.id || "guest")}
      initialProfile={initialProfile}
      onCloseEdit={onCloseEdit}
      {...props}
    />
  );
}

function CastingWorkspace({
  catalogService,
  runProtected,
  user = null,
  initialProfile = null,
  onCloseEdit = null,
}) {
  const [selectedCasting, setSelectedCasting] = useState(null);
  const [previewProfile, setPreviewProfile] = useState(null);
  const isAdmin = user?.role === "ADMIN" || Boolean(initialProfile);
  const [mode, setMode] = useState(initialProfile ? "register" : "search");
  const [query, setQuery] = useState("");
  const [genderId, setGenderId] = useState("");
  const [minAge, setMinAge] = useState("");
  const [skinToneId, setSkinToneId] = useState("");
  const [cultureId, setCultureId] = useState("");
  const [artisticProfileId, setArtisticProfileId] = useState("");
  const [hairColorId, setHairColorId] = useState("");
  const [eyeColorId, setEyeColorId] = useState("");
  const [availability, setAvailability] = useState("");
  const [rateUnit, setRateUnit] = useState("");
  const [maxRate, setMaxRate] = useState("");
  const [catalogOptions, setCatalogOptions] = useState({
    genders: [], skinTones: [], cultures: [], shirtSizes: [], hairColors: [], eyeColors: [], artisticProfiles: [], languages: [], experienceLevels: [],
  });
  const [catalogOptionsError, setCatalogOptionsError] = useState("");
  const [hourlyEnabled, setHourlyEnabled] = useState(false);
  const [halfDayEnabled, setHalfDayEnabled] = useState(false);
  const [dailyEnabled, setDailyEnabled] = useState(true);
  const [formKey, setFormKey] = useState(0);
  const [headshotFiles, setHeadshotFiles] = useState([]);
  const [fullBodyFiles, setFullBodyFiles] = useState([]);
  const [profilePhotoFiles, setProfilePhotoFiles] = useState([]);
  const [additionalPhotoSlots, setAdditionalPhotoSlots] = useState(() => Array(4).fill(null));
  const [coverPhotoIndex, setCoverPhotoIndex] = useState(null);
  const images = additionalPhotoSlots.flatMap((slot) => slot?.file ? [slot.file] : []);
  const retainedAdditionalPhotos = additionalPhotoSlots.flatMap((slot) => slot?.photo ? [slot.photo] : []);
  const [reelFile, setReelFile] = useState(null);
  const [reelDuration, setReelDuration] = useState(null);
  const [retainReel, setRetainReel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [ownProfile, setOwnProfile] = useState(initialProfile);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileRevision, setProfileRevision] = useState(0);
  const [socialLinks, setSocialLinks] = useState([]);
  const requestMine = useCallback((page, signal) => catalogService.listMyCastings({
    page, size: 12, sort: "createdAt,desc",
  }, signal), [catalogService, profileRevision]);
  const openProfile = (record = null) => {
    setOwnProfile(record);
    setProfileError("");
    setError("");
    setFieldErrors({});
    setMessage("");
    setFormKey((value) => value + 1);
    setMode("register");
  };

  const requestAuthentication = useCallback(() => {
    void runProtected(() => undefined).catch(() => undefined);
  }, [runProtected]);

  const handleModeChange = (nextMode) => {
    if (busy) return;
    if (isAdmin && nextMode === "register") openProfile();
    setMode(nextMode);
    if (nextMode === "register" && !user) requestAuthentication();
  };

  const request = useCallback(
    (page, signal) => {
      if (minAge !== "" && (!Number.isInteger(Number(minAge)) || Number(minAge) < 18 || Number(minAge) > 100)) throw new Error("Edad mínima: indica un número entero entre 18 y 100.");
      if (rateUnit && maxRate !== "" && (!Number.isFinite(Number(maxRate)) || Number(maxRate) < 0)) throw new Error("Presupuesto máximo: indica un número mayor o igual que cero.");
      return catalogService.listCasting({
      q: query.trim(),
      genderId: genderId || undefined,
      minAge: minAge || undefined,
      skinToneId: skinToneId || undefined,
      cultureId: cultureId || undefined,
      artisticProfileId: artisticProfileId || undefined,
      hairColorId: hairColorId || undefined,
      eyeColorId: eyeColorId || undefined,
      availability: availability.trim() || undefined,
      rateUnit: rateUnit || undefined,
      maxRate: rateUnit && maxRate ? maxRate : undefined,
      page,
      size: 12,
      sort: "createdAt,desc",
    }, signal);
    },
    [artisticProfileId, availability, catalogService, cultureId, eyeColorId, hairColorId, maxRate, minAge, query, rateUnit, genderId, skinToneId],
  );
  const catalog = useCatalogPage(request);

  useEffect(() => {
    const controller = new AbortController();
    setCatalogOptionsError("");
    catalogService.getCastingCatalogs(controller.signal)
      .then(setCatalogOptions)
      .catch((loadError) => {
        if (loadError?.name !== "AbortError") setCatalogOptionsError(requestErrorMessage(loadError, "No se pudieron cargar los catálogos de casting."));
      });
    return () => controller.abort();
  }, [catalogService]);

  useEffect(() => {
    if (initialProfile || isAdmin) {
      setProfileLoading(false);
      return undefined;
    }
    if (!user?.id) {
      setOwnProfile(null);
      setProfileLoading(false);
      setProfileError("");
      return undefined;
    }

    const controller = new AbortController();
    setProfileLoading(true);
    setProfileError("");
    catalogService.getMyCasting(controller.signal)
      .then((profile) => { if (!controller.signal.aborted) setOwnProfile(profile); })
      .catch((loadError) => {
        if (loadError?.name !== "AbortError") {
          setProfileError(requestErrorMessage(loadError, "No se pudo cargar tu perfil de casting.", castingFieldLabels()));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setProfileLoading(false);
      });
    return () => controller.abort();
  }, [catalogService, profileRevision, user?.id, isAdmin]);

  useEffect(() => {
    setHourlyEnabled(Boolean(ownProfile?.rates?.hourly));
    setHalfDayEnabled(Boolean(ownProfile?.rates?.halfDay));
    setDailyEnabled(ownProfile ? Boolean(ownProfile.rates?.daily) : true);
    setSocialLinks((ownProfile?.socialLinks || []).map(socialLinkRow));
    const photos = ownProfile?.additionalPhotos || [];
    setAdditionalPhotoSlots(Array.from({ length: Math.max(4, photos.length) }, (_, index) => photos[index] ? { photo: photos[index] } : null));
    setCoverPhotoIndex(photos.length ? 0 : null);
    setRetainReel(Boolean(ownProfile?.reel));
    setHeadshotFiles([]);
    setFullBodyFiles([]);
    setProfilePhotoFiles([]);
    setReelFile(null);
    setReelDuration(null);
  }, [ownProfile, formKey]);

  const updateSocialLink = (key, field, value) => {
    setSocialLinks((current) => current.map((link) => (
      link.key === key ? { ...link, [field]: value } : link
    )));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const fields = {
      ...Object.fromEntries(values.entries()),
      artisticProfileIds: values.getAll("artisticProfileIds"),
      languageIds: values.getAll("languageIds"),
    };
    const payload = buildCastingSubmissionCommand({
      fields,
      socialLinks,
      additionalPhotoSlots,
      additionalPhotoUploads: images,
      coverPhotoIndex,
      retainReel,
      currentReelId: ownProfile?.reel?.id || null,
      ratesEnabled: { hourly: hourlyEnabled, halfDay: halfDayEnabled, daily: dailyEnabled },
    });
    setBusy(true);
    setError("");
    setFieldErrors({});
    setMessage("");
    try {
      const validationErrors = validateCastingData(payload, catalogOptions, ownProfile);
      if (Object.keys(validationErrors).length) {
        setFieldErrors(validationErrors);
        setError("Revisa los campos indicados antes de enviar tu perfil.");
        return;
      }
      const requiredPhotos = [
        [headshotFiles[0], ownProfile?.headshot, "la foto principal / headshot"],
        [fullBodyFiles[0], ownProfile?.fullBodyPhoto, "la foto de cuerpo completo"],
        [profilePhotoFiles[0], ownProfile?.profilePhoto, "la foto de perfil"],
      ];
      const missingPhoto = requiredPhotos.find(([replacement, current]) => !replacement && !current);
      if (missingPhoto) {
        setError(`Debe subir ${missingPhoto[2]}.`);
        return;
      }
      const allNewPhotos = [...headshotFiles, ...fullBodyFiles, ...profilePhotoFiles, ...images];
      allNewPhotos.forEach((file) => validateImageFile(file));
      if (retainedAdditionalPhotos.length + images.length > 4) {
        setFieldErrors({ additionalPhotos: "Se permiten máximo 4 fotografías adicionales, contando las conservadas y las nuevas." });
        return;
      }
      if (reelFile && (reelFile.type !== "video/mp4" || reelFile.size < 1024 * 1024 || reelFile.size > 40 * 1024 * 1024)) {
        setError("El reel debe ser MP4 y pesar entre 1 MB y 40 MB.");
        return;
      }
      if (reelFile && (reelDuration == null || !Number.isFinite(reelDuration))) {
        setFieldErrors({ reel: "Espera a que se lea la duración. Si no se puede reproducir, selecciona otro MP4." });
        return;
      }
      if (reelFile && (reelDuration < 10 || reelDuration > 30)) {
        setError("El reel debe durar entre 10 y 30 segundos.");
        return;
      }
      const media = {
        headshot: headshotFiles[0] || null,
        fullBodyPhoto: fullBodyFiles[0] || null,
        profilePhoto: profilePhotoFiles[0] || null,
        additionalPhotos: images,
        reel: reelFile,
      };
      if (ownProfile) {
        await runProtected(() => catalogService.updateCasting(ownProfile.id, payload, media));
        setMessage(isAdmin ? "Casting actualizado." : "Perfil actualizado. Volvió a quedar pendiente de aprobación.");
        if (!isAdmin) setProfileLoading(true);
      } else {
        await runProtected(() => catalogService.createCasting(payload, media));
        setMessage("Perfil enviado. Quedará visible cuando sea aprobado.");
        form.reset();
        setSocialLinks([]);
      }
      setAdditionalPhotoSlots((current) => current.map((slot) => slot?.photo ? slot : null));
      setHeadshotFiles([]);
      setFullBodyFiles([]);
      setProfilePhotoFiles([]);
      setReelFile(null);
      setFormKey((value) => value + 1);
      setProfileRevision((value) => value + 1);
      if (onCloseEdit) {
        onCloseEdit();
        return;
      }
      if (isAdmin) { setOwnProfile(null); setMode("mine"); }
    } catch (submitError) {
      if (submitError?.code !== "AUTH_CANCELLED") {
        setFieldErrors(normalizeCastingErrors(submitError?.details || submitError?.validationErrors));
        setError(submitError?.message || "No se pudo enviar el perfil.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="workspace-view">
      <ViewIntro
        compact
        eyebrow="Casting"
        title="Encuentra el talento correcto"
        copy="Explora la base de actores o crea un nuevo perfil."
      />
      <Tabs
        label="Opciones de casting"
        value={mode}
        onChange={handleModeChange}
        items={isAdmin
          ? [["search", "Buscar actores"], ["mine", "Mis castings"], ["register", ownProfile ? "Editar casting" : "Nuevo casting"]]
          : [["search", "Buscar actores"], ["register", user ? "Mi perfil" : "Registrar actor"]]}
      />
      {catalogOptionsError && <Notice className="my-4" role="alert" tone="danger">{catalogOptionsError}</Notice>}
      {!user && error && <Notice className="my-4" role="alert" tone="danger">{error}</Notice>}
      {mode === "search" ? (
        <SearchPanel
          placeholder="Buscar por nombre o descripción"
          filters={[]}
          activeFilterCount={[
            genderId,
            minAge,
            skinToneId,
            cultureId,
            artisticProfileId,
            hairColorId,
            eyeColorId,
            availability,
            rateUnit,
            rateUnit ? maxRate : "",
          ].filter(Boolean).length}
          filterContent={(
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <SelectField label="Género" value={genderId} onChange={(event) => setGenderId(event.target.value)}>
                  <option value="">Todos</option>
                  {catalogOptions.genders.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
              </SelectField>
              <TextField label="Edad mínima" min="18" type="number" value={minAge} onChange={(event) => setMinAge(event.target.value)} />
              <SelectField label="Tono de piel" value={skinToneId} onChange={(event) => setSkinToneId(event.target.value)}>
                <option value="">Todos</option>
                {catalogOptions.skinTones.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
              </SelectField>
              <SelectField label="Cultura" value={cultureId} onChange={(event) => setCultureId(event.target.value)}>
                <option value="">Todas</option>
                {catalogOptions.cultures.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
              </SelectField>
              <SelectField label="Perfil artístico" value={artisticProfileId} onChange={(event) => setArtisticProfileId(event.target.value)}>
                <option value="">Todos</option>
                {catalogOptions.artisticProfiles.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
              </SelectField>
              <SelectField label="Color de cabello" value={hairColorId} onChange={(event) => setHairColorId(event.target.value)}>
                <option value="">Todos</option>
                {catalogOptions.hairColors.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
              </SelectField>
              <SelectField label="Color de ojos" value={eyeColorId} onChange={(event) => setEyeColorId(event.target.value)}>
                <option value="">Todos</option>
                {catalogOptions.eyeColors.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
              </SelectField>
              <TextField label="Disponibilidad" value={availability} onChange={(event) => setAvailability(event.target.value)} />
              <SelectField label="Modalidad de tarifa" value={rateUnit} onChange={(event) => setRateUnit(event.target.value)}>
                <option value="">Cualquiera</option>
                <option value="HOURLY">Por hora</option>
                <option value="HALF_DAY">Por media jornada</option>
                <option value="DAILY">Por jornada completa</option>
              </SelectField>
              <TextField label="Presupuesto máximo" min="0" step="0.01" type="number" disabled={!rateUnit} value={maxRate} onChange={(event) => setMaxRate(event.target.value)} />
            </div>
          )}
          query={query}
          onQueryChange={setQuery}
        >
          <CatalogGrid
            records={catalog.records}
            emptyMessage="No encontramos actores con esa búsqueda."
            error={catalog.error}
            loading={catalog.loading}
            loadingMore={catalog.loadingMore}
            onViewDetails={setSelectedCasting}
          />
          <CatalogLoadState {...catalog} onLoadMore={catalog.loadMore} />
        </SearchPanel>
      ) : !user ? (
        <AuthenticationRequired
          description="Accede a tu cuenta para crear y administrar tu perfil de casting."
          title="Inicia sesión para registrar un actor"
          onLogin={requestAuthentication}
        />
      ) : isAdmin && mode === "mine" ? (
        <OwnedRecordsView title="Mis castings" description="Tu cuenta de administrador puede registrar y gestionar varios perfiles de casting. Cada uno conserva sus propios datos y archivos."
          createLabel="Crear casting" emptyMessage="Aún no tienes castings registrados"
          request={requestMine} onCreate={() => openProfile()} onEdit={openProfile} message={message} />
      ) : profileLoading ? (
        <LoadingSkeletons label="Cargando tu perfil" variant="profile" />
      ) : profileError ? (
        <Notice className="grid justify-items-start gap-3" role="alert" tone="danger">
          <p className="m-0">{profileError}</p>
          <Button size="compact" type="button" onClick={() => setProfileRevision((value) => value + 1)}>
            Reintentar
          </Button>
        </Notice>
      ) : (
        <>
        {isAdmin && <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="m-0 text-xl font-semibold">{ownProfile ? `Editar: ${ownProfile.artisticName || ownProfile.fullName}` : "Registrar un nuevo casting"}</h2>
          <Button variant="secondary" disabled={busy} onClick={onCloseEdit ? onCloseEdit : () => setMode("mine")}>
            {onCloseEdit ? "Volver a moderación" : "Volver a mis castings"}
          </Button>
        </header>}
        {ownProfile && (
          <section className="my-5 grid gap-3 rounded-chris-card bg-white/3 p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center">
            <div className="grid gap-1">
              <span className="text-xs tracking-wide text-white/40 uppercase">Estado del perfil</span>
              <strong className="text-white">{PROFILE_STATUS[ownProfile.status]?.[0] || ownProfile.status}</strong>
            </div>
            <p className="m-0 text-sm text-chris-muted">{PROFILE_STATUS[ownProfile.status]?.[1]}</p>
            <Button className="w-full sm:w-auto" size="compact" variant="secondary" onClick={() => setPreviewProfile(ownProfile)}>
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></svg>
              Previsualizar perfil
            </Button>
            {ownProfile.status === "REJECTED" && ownProfile.rejectionReason && (
              <Notice className="sm:col-span-3" tone="danger"><strong>Motivo:</strong> {ownProfile.rejectionReason}</Notice>
            )}
          </section>
        )}
        <RegistrationForm
          key={`${formKey}-${ownProfile?.id || "new"}`}
          busy={busy}
          busyLabel="Optimizando fotos y enviando…"
          error={error}
          validationErrors={fieldErrors}
          fieldLabels={castingFieldLabels(socialLinks)}
          noValidate
          message={message}
          submitLabel={ownProfile ? "Actualizar perfil" : "Guardar perfil"}
          onSubmit={handleSubmit}
        >
          <CastingFormSection
            description="Información pública y medios de contacto del perfil. Los datos de la cuenta se muestran solo como referencia."
            index="01"
            layout="grid-cols-1 sm:grid-cols-12"
            title="Identidad y contacto"
          >
            <div className="grid gap-3 rounded-xl bg-black/15 p-3 sm:col-span-12 sm:grid-cols-2">
              <FormField density="compact" label="Nombres de la cuenta" value={user.givenNames || ""} disabled />
              <FormField density="compact" label="Apellidos de la cuenta" value={user.familyNames || ""} disabled />
              <small className="text-chris-subtle sm:col-span-2">Estos datos provienen de tu cuenta y no se modifican desde el perfil de casting.</small>
            </div>
            <FormField className="sm:col-span-6" density="compact" label="Nombre artístico" name="artisticName" maxLength={120} defaultValue={ownProfile?.artisticName} required />
            <FormField className="sm:col-span-6" density="compact" label="Correo de contacto" name="contactEmail" type="email" maxLength={190} autoComplete="email" defaultValue={ownProfile?.contactEmail || user?.email || ""} required />
            <FormField className="max-w-28 sm:col-span-2" density="compact" label="Edad" name="age" type="number" min="18" max="100" defaultValue={ownProfile?.age} required />
            <FormField className="sm:col-span-4" density="compact" label="Género" name="genderId" required defaultValue={ownProfile?.gender?.id || ""} options={[["", "Seleccionar"], ...includeCurrentOptions(catalogOptions.genders, ownProfile?.gender).map((option) => [option.id, option.name])]} />
            <FormField className="sm:col-span-6" density="compact" label="Cultura" name="cultureId" defaultValue={ownProfile?.culture?.id || ""} required options={[["", "Seleccionar"], ...includeCurrentOptions(catalogOptions.cultures, ownProfile?.culture).map((option) => [option.id, `${option.name}${option.active === false ? " (inactiva)" : ""}`])]} />
          </CastingFormSection>

          <CastingFormSection
            description="Medidas y rasgos utilizados para búsquedas y preselecciones."
            index="02"
            layout="grid-cols-2 sm:grid-cols-12"
            title="Perfil físico"
          >
            <FormField className="sm:col-span-3" density="compact" label="Estatura (cm)" name="heightCm" type="number" min="100" max="230" step="1" defaultValue={ownProfile?.heightCm} required />
            <FormField className="sm:col-span-3" density="compact" label="Talla de camiseta" name="shirtSizeId" defaultValue={ownProfile?.shirtSize?.id || ""} required options={[["", "Seleccionar"], ...includeCurrentOptions(catalogOptions.shirtSizes, ownProfile?.shirtSize).map((option) => [option.id, option.name])]} />
            <FormField className="sm:col-span-3" density="compact" label="Talla de pantalón" name="pantsSize" type="number" min="20" max="80" step="0.5" defaultValue={ownProfile?.pantsSize} required />
            <FormField className="sm:col-span-3" density="compact" label="Talla de zapatos" name="shoeSize" type="number" min="25" max="55" step="0.5" defaultValue={ownProfile?.shoeSize} required />
            <FormField className="col-span-2 sm:col-span-4" density="compact" label="Color de cabello" name="hairColorId" defaultValue={ownProfile?.hairColor?.id || ""} required options={[["", "Seleccionar"], ...includeCurrentOptions(catalogOptions.hairColors, ownProfile?.hairColor).map((option) => [option.id, option.name])]} />
            <FormField className="col-span-2 sm:col-span-4" density="compact" label="Color de ojos" name="eyeColorId" defaultValue={ownProfile?.eyeColor?.id || ""} required options={[["", "Seleccionar"], ...includeCurrentOptions(catalogOptions.eyeColors, ownProfile?.eyeColor).map((option) => [option.id, option.name])]} />
            <FormField className="col-span-2 sm:col-span-4" density="compact" label="Tono de piel" name="skinToneId" defaultValue={ownProfile?.skinTone?.id || ""} required options={[["", "Seleccionar"], ...includeCurrentOptions(catalogOptions.skinTones, ownProfile?.skinTone).map((option) => [option.id, option.name])]} />
          </CastingFormSection>
          <CastingFormSection
            description="Aptitudes, idiomas y trayectoria profesional."
            index="03"
            title="Perfil artístico"
          >
            <div className="grid gap-3 rounded-xl bg-black/15 p-4 sm:col-span-2">
              <span className="text-sm text-chris-muted">Aptitudes artísticas</span>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {includeCurrentOptions(catalogOptions.artisticProfiles, ownProfile?.artisticProfiles || []).map((option) => (
                <CheckboxField className="gap-2" defaultChecked={ownProfile?.artisticProfiles?.some((item) => item.id === option.id)} key={option.id} name="artisticProfileIds" value={option.id}>
                  {option.name}{option.active === false ? " (inactivo)" : ""}
                </CheckboxField>
              ))}
              </div>
            </div>
            <div className="grid gap-3 rounded-xl bg-black/15 p-4">
              <span className="text-sm text-chris-muted">Idiomas</span>
              <div className="grid gap-2">
                {includeCurrentOptions(catalogOptions.languages, ownProfile?.languages || []).map((option) => (
                  <CheckboxField className="gap-2" defaultChecked={ownProfile?.languages?.some((item) => item.id === option.id)} key={option.id} name="languageIds" value={option.id}>
                    {option.name}{option.active === false ? " (inactivo)" : ""}
                  </CheckboxField>
                ))}
              </div>
            </div>
            <FormField density="compact" label="Nivel de experiencia" name="experienceLevelId" defaultValue={ownProfile?.experienceLevel?.id || ""} required options={[["", "Seleccionar"], ...includeCurrentOptions(catalogOptions.experienceLevels, ownProfile?.experienceLevel).map((option) => [option.id, option.name])]} />
          </CastingFormSection>

          <CastingFormSection
            description="Presentación personal, disponibilidad y enlaces públicos."
            index="04"
            title="Presentación y disponibilidad"
          >
            <FormField controlClassName="min-h-36" label="Sobre mí" name="aboutMe" defaultValue={ownProfile?.aboutMe} textarea maxLength={3000} required />
            <FormField controlClassName="min-h-36" label="Horarios disponibles" name="availability" defaultValue={ownProfile?.availability} textarea maxLength={2000} required />
          <fieldset className="col-span-full grid gap-4 rounded-xl bg-black/15 p-4">
            <legend className="px-2 text-sm text-chris-muted">Redes sociales <span className="text-chris-subtle">(opcionales)</span></legend>
            {socialLinks.length === 0 ? (
              <p className="m-0 text-sm text-chris-subtle">Añade Instagram, TikTok, un portafolio u otra red que quieras mostrar.</p>
            ) : (
              <div className="grid gap-3">
                {socialLinks.map((link, index) => (
                  <div className="grid gap-3 rounded-xl border border-white/10 bg-black/15 p-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)_auto] sm:items-end" key={link.key}>
                    <FormField
                      label={`Red social ${index + 1}`}
                      name={`socialLinks[${index}].platform`}
                      value={link.platform}
                      maxLength="50"
                      placeholder="Instagram"
                      required
                      onChange={(event) => updateSocialLink(link.key, "platform", event.target.value)}
                    />
                    <FormField
                      label={`URL de red social ${index + 1}`}
                      name={`socialLinks[${index}].url`}
                      value={link.url}
                      type="url"
                      maxLength="500"
                      placeholder="https://instagram.com/usuario"
                      pattern="https://.*"
                      required
                      onChange={(event) => updateSocialLink(link.key, "url", event.target.value)}
                    />
                    <Button
                      aria-label={`Eliminar red social ${index + 1}`}
                      size="compact"
                      variant="danger"
                      onClick={() => setSocialLinks((current) => current.filter((item) => item.key !== link.key))}
                    >
                      Eliminar
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <Button
              className="justify-self-start"
              disabled={socialLinks.length >= 10}
              size="compact"
              variant="secondary"
              onClick={() => setSocialLinks((current) => [...current, socialLinkRow()])}
            >
              Añadir red social
            </Button>
            {socialLinks.length >= 10 && <small className="text-chris-subtle">Puedes añadir hasta 10 enlaces.</small>}
          </fieldset>
          </CastingFormSection>

          <CastingFormSection
            description="Activa únicamente las modalidades que ofreces y añade sus valores aproximados."
            index="05"
            layout="grid-cols-1"
            title="Tarifas en USD"
          >
            <div className="grid items-start gap-3 lg:grid-cols-3">
              <RateOption
                description="Define el valor de una hora de trabajo."
                enabled={hourlyEnabled}
                onToggle={setHourlyEnabled}
                title="Tarifa por hora"
              >
                <div className="grid gap-3">
                  <FormField label="Valor por hora" name="hourlyRate" type="number" min="0.01" max="9999999999.99" step="0.01" defaultValue={ownProfile?.rates?.hourly?.value} required />
                  <NegotiableRate defaultChecked={ownProfile?.rates?.hourly?.negotiable} label="Tarifa por hora negociable" name="hourlyNegotiable" />
                </div>
              </RateOption>
              <RateOption
                description="Define el valor aproximado de media jornada."
                enabled={halfDayEnabled}
                onToggle={setHalfDayEnabled}
                title="Tarifa por media jornada"
              >
                <div className="grid gap-3">
                  <FormField label="Valor por media jornada" name="halfDayRate" type="number" min="0.01" max="9999999999.99" step="0.01" defaultValue={ownProfile?.rates?.halfDay?.value} required />
                  <NegotiableRate defaultChecked={ownProfile?.rates?.halfDay?.negotiable} label="Tarifa por media jornada negociable" name="halfDayNegotiable" />
                </div>
              </RateOption>
              <RateOption
                description="Define el valor de una jornada completa."
                enabled={dailyEnabled}
                onToggle={setDailyEnabled}
                title="Tarifa por jornada completa"
              >
                <div className="grid gap-3">
                  <FormField label="Valor por jornada completa" name="dailyRate" type="number" min="0.01" max="9999999999.99" step="0.01" defaultValue={ownProfile?.rates?.daily?.value} required />
                  <NegotiableRate defaultChecked={ownProfile?.rates?.daily?.negotiable} label="Tarifa por jornada completa negociable" name="dailyNegotiable" />
                </div>
              </RateOption>
            </div>
          </CastingFormSection>

          <CastingFormSection
            description="Añade las fotografías necesarias para presentar tu perfil al equipo de producción."
            index="06"
            layout="grid-cols-1"
            title="Material audiovisual"
          >
            <div className="grid items-stretch gap-4 lg:grid-cols-3">
              <CastingPhotoRequirement
                description="Rostro frontal, visible y sin filtros."
                title="Primer plano / headshot"
                type="headshot"
              >
                <ImageField
                  compact
                  label="Foto principal / headshot"
                  currentImageUrl={ownProfile?.headshot?.url}
                  currentImageLabel="Primer plano"
                  hint="1 imagen"
                  name="headshot"
                  maxFiles={1}
                  files={headshotFiles}
                  onFilesChange={setHeadshotFiles}
                />
              </CastingPhotoRequirement>
              <CastingPhotoRequirement
                description="Figura completa, desde la cabeza hasta los pies."
                title="Cuerpo completo"
                type="full-body"
              >
                <ImageField
                  compact
                  label="Foto de cuerpo completo"
                  currentImageUrl={ownProfile?.fullBodyPhoto?.url}
                  currentImageLabel="Cuerpo completo"
                  hint="1 imagen"
                  name="fullBodyPhoto"
                  maxFiles={1}
                  files={fullBodyFiles}
                  onFilesChange={setFullBodyFiles}
                />
              </CastingPhotoRequirement>
              <CastingPhotoRequirement
                description="Rostro de lado con los rasgos bien visibles."
                title="Perfil lateral"
                type="profile"
              >
                <ImageField
                  compact
                  label="Foto de perfil"
                  currentImageUrl={ownProfile?.profilePhoto?.url}
                  currentImageLabel="Perfil lateral"
                  hint="1 imagen"
                  name="profilePhoto"
                  maxFiles={1}
                  files={profilePhotoFiles}
                  onFilesChange={setProfilePhotoFiles}
                />
              </CastingPhotoRequirement>
            </div>

            <CastingPhotoRequirement
              description="Otros looks, expresiones o trabajos recientes."
              optional
              title="Galería adicional"
              type="gallery"
            >
              <ImageSlotsField slots={additionalPhotoSlots} onChange={setAdditionalPhotoSlots} coverIndex={coverPhotoIndex} onCoverChange={setCoverPhotoIndex} />
            </CastingPhotoRequirement>
            {ownProfile?.reel && retainReel && !reelFile && (
              <div className="col-span-full grid gap-3 rounded-xl border border-white/10 p-4">
                <strong className="text-sm text-white">Reel actual</strong>
                <video className="max-h-72 w-full rounded-xl bg-black object-contain" controls preload="metadata" src={ownProfile.reel.url} />
                <Button size="compact" variant="danger" onClick={() => setRetainReel(false)}>Eliminar reel actual</Button>
              </div>
            )}
            <VideoField file={reelFile} onFileChange={(file) => { setReelFile(file); if (file) setRetainReel(false); }} onDurationChange={setReelDuration} />
          </CastingFormSection>

          <CastingFormSection
            description="Estas autorizaciones son específicas para publicar y utilizar la ficha dentro del servicio; no sustituyen los términos generales."
            index="07"
            layout="grid-cols-1"
            title="Autorización de publicación"
          >
            <CheckboxField name="publicationAuthorized" required>
              Autorizo la publicación en el catálogo, portafolio y cotizaciones de todos los campos visibles de este perfil.
            </CheckboxField>
            <CheckboxField name="sensitiveDataAuthorized" required>
              Autorizo expresamente el tratamiento y publicación de género, tono de piel, cultura y demás características seleccionadas para búsquedas de casting.
            </CheckboxField>
            <CheckboxField name="mediaRightsConfirmed" required>
              Confirmo que tengo derechos o permisos sobre las fotografías, el video y la voz, y autorizo su almacenamiento, adaptación técnica y exhibición dentro del servicio.
            </CheckboxField>
            <small className="text-chris-subtle">La autorización no incluye entrenamiento de inteligencia artificial, reventa ni publicidad ajena. Puedes solicitar su revocación por el canal de privacidad.</small>
          </CastingFormSection>
        </RegistrationForm>
        </>
      )}
      {selectedCasting && <CastingDetailDialog catalogService={catalogService} record={selectedCasting} onClose={() => setSelectedCasting(null)} />}
      {previewProfile && <CastingDetailDialog catalogService={catalogService} preview record={previewProfile} onClose={() => setPreviewProfile(null)} />}
    </div>
  );
}
