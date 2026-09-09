import {
  AG, AI, AR, AW, BB, BL, BM, BO, BQ, BR, BS, BZ, CA, CL, CO, CR, CU, CW,
  DM, DO, EC, FK, GD, GF, GL, GP, GT, GY, HN, HT, JM, KN, KY, LC, MF, MQ,
  MS, MX, NI, PA, PE, PM, PR, PY, SR, SV, SX, TC, TT, US, UY, VC, VE, VG, VI,
} from "country-flag-icons/react/3x2";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { classNames } from "../ui/classNames.js";
import {
  AMERICAS_PHONE_COUNTRIES,
  formatPhoneNumberDigits,
  getPhoneCountryCallingCode,
  getPhoneCountryLabel,
  getPhoneNumberMaxDigits,
  getPhoneNumberPlaceholder,
} from "./internationalPhone.js";

const AMERICAS_FLAGS = {
  AG, AI, AR, AW, BB, BL, BM, BO, BQ, BR, BS, BZ, CA, CL, CO, CR, CU, CW,
  DM, DO, EC, FK, GD, GF, GL, GP, GT, GY, HN, HT, JM, KN, KY, LC, MF, MQ,
  MS, MX, NI, PA, PE, PM, PR, PY, SR, SV, SX, TC, TT, US, UY, VC, VE, VG, VI,
};

function normalizeSearch(value) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("es");
}

function CountrySelect({ value, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef(null);
  const searchRef = useRef(null);
  const triggerRef = useRef(null);
  const Flag = AMERICAS_FLAGS[value];
  const callingCode = `+${getPhoneCountryCallingCode(value)}`;
  const normalizedQuery = normalizeSearch(query.trim());
  const countries = useMemo(() => AMERICAS_PHONE_COUNTRIES.filter((country) => {
    if (!normalizedQuery) return true;
    return normalizeSearch(`${getPhoneCountryLabel(country)} +${getPhoneCountryCallingCode(country)}`)
      .includes(normalizedQuery);
  }), [normalizedQuery]);

  useEffect(() => {
    if (!open) return undefined;
    searchRef.current?.focus();
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [open]);

  const chooseCountry = (country) => {
    onChange(country);
    setOpen(false);
    setQuery("");
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  return (
    <span
      className="chris-phone-country"
      ref={rootRef}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="chris-phone-country-trigger"
        aria-label="País del teléfono"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
      >
        {Flag && <span className="chris-phone-flag" aria-hidden="true"><Flag /></span>}
        <strong>{callingCode}</strong>
        <span className={classNames("chris-phone-country-arrow", open && "is-open")} aria-hidden="true" />
      </button>
      {open && (
        <span className="chris-phone-country-menu">
          <span className="chris-phone-country-search-wrap">
            <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg>
            <input
              ref={searchRef}
              className="chris-phone-country-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar país o prefijo"
              aria-label="Buscar país"
            />
          </span>
          <span className="chris-phone-country-list" role="listbox" aria-label="Países de América">
            {countries.map((country) => {
              const OptionFlag = AMERICAS_FLAGS[country];
              const selected = country === value;
              return (
                <button
                  type="button"
                  className={classNames("chris-phone-country-option", selected && "is-selected")}
                  key={country}
                  role="option"
                  aria-selected={selected}
                  onClick={() => chooseCountry(country)}
                >
                  <span className="chris-phone-flag" aria-hidden="true">{OptionFlag && <OptionFlag />}</span>
                  <span>{getPhoneCountryLabel(country)}</span>
                  <strong>+{getPhoneCountryCallingCode(country)}</strong>
                  {selected && <span className="chris-phone-country-check" aria-hidden="true">✓</span>}
                </button>
              );
            })}
            {countries.length === 0 && <span className="chris-phone-country-empty">No encontramos ese país.</span>}
          </span>
        </span>
      )}
    </span>
  );
}

export function InternationalPhoneField({
  className = "",
  disabled = false,
  error = "",
  onChange,
  value,
}) {
  const errorId = useId();
  const [country, setCountry] = useState("EC");
  const callingCodeDigits = getPhoneCountryCallingCode(country);
  const maximumDigits = getPhoneNumberMaxDigits(country);
  const internationalDigits = String(value || "").replace(/\D/g, "");
  const nationalDigits = internationalDigits.startsWith(callingCodeDigits)
    ? internationalDigits.slice(callingCodeDigits.length)
    : internationalDigits;

  const changeCountry = (nextCountry) => {
    setCountry(nextCountry);
    onChange(undefined);
  };

  const changePhoneNumber = (event) => {
    const nextDigits = event.target.value.replace(/\D/g, "").slice(0, maximumDigits);
    if (!nextDigits) {
      onChange(undefined);
      return;
    }
    onChange(`+${callingCodeDigits}${nextDigits}`);
  };

  return (
    <div className={classNames("international-phone-field", className)}>
      <span>Teléfono <small>País y número</small></span>
      <span className={classNames("chris-phone-input", error && "is-invalid")}>
        <CountrySelect value={country} onChange={changeCountry} disabled={disabled} />
        <input
          className="PhoneInputInput"
          type="tel"
          inputMode="numeric"
          value={formatPhoneNumberDigits(nationalDigits)}
          onChange={changePhoneNumber}
          disabled={disabled}
          required
          autoComplete="tel"
          aria-label="Teléfono"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          placeholder={getPhoneNumberPlaceholder(country)}
          maxLength={getPhoneNumberPlaceholder(country).length}
        />
      </span>
      {error && <small className="international-phone-error" id={errorId} role="alert">{error}</small>}
    </div>
  );
}
