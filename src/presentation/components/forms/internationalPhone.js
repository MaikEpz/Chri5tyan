import {
  getCountryCallingCode,
  isValidPhoneNumber,
  parsePhoneNumber,
} from "react-phone-number-input/max";
import labels from "react-phone-number-input/locale/es";
import { Metadata } from "libphonenumber-js/core";
import phoneMetadata from "libphonenumber-js/max/metadata";

const AMERICAS_COUNTRIES = Object.freeze([
  "AI", "AG", "AR", "AW", "BS", "BB", "BZ", "BM", "BO", "BQ", "BR",
  "CA", "KY", "CL", "CO", "CR", "CU", "CW", "DM", "DO", "EC", "SV",
  "FK", "GF", "GL", "GD", "GP", "GT", "GY", "HT", "HN", "JM", "MQ",
  "MX", "MS", "NI", "PA", "PY", "PE", "PR", "BL", "KN", "LC", "MF",
  "PM", "VC", "SX", "SR", "TT", "TC", "US", "UY", "VE", "VG", "VI",
]);
const PRIORITY_COUNTRIES = ["EC", "US", "CA", "MX"];
const MAX_PHONE_DIGITS = new Map();
const metadata = new Metadata(phoneMetadata);

export const AMERICAS_PHONE_COUNTRIES = Object.freeze([...AMERICAS_COUNTRIES].sort((left, right) => {
  const leftPriority = PRIORITY_COUNTRIES.indexOf(left);
  const rightPriority = PRIORITY_COUNTRIES.indexOf(right);
  if (leftPriority >= 0 || rightPriority >= 0) {
    if (leftPriority < 0) return 1;
    if (rightPriority < 0) return -1;
    return leftPriority - rightPriority;
  }
  return labels[left].localeCompare(labels[right], "es");
}));

export function getPhoneCountryLabel(country) {
  return labels[country];
}

export function getPhoneCountryCallingCode(country) {
  return getCountryCallingCode(country);
}

export function getPhoneNumberPlaceholder(country) {
  return formatPhoneNumberDigits("X".repeat(getPhoneNumberMaxDigits(country)));
}

export function getPhoneNumberMaxDigits(country) {
  if (MAX_PHONE_DIGITS.has(country)) return MAX_PHONE_DIGITS.get(country);

  metadata.selectNumberingPlan(country);
  const possibleLengths = metadata.type("MOBILE")?.possibleLengths()
    || metadata.possibleLengths()
    || [17];
  const maximum = Math.max(...possibleLengths);

  MAX_PHONE_DIGITS.set(country, maximum);
  return maximum;
}

export function formatPhoneNumberDigits(value) {
  const characters = String(value || "").replace(/\s/g, "");
  if (!characters) return "";

  const groups = [];
  let remaining = characters;
  while (remaining.length > 4) {
    groups.push(remaining.slice(0, 3));
    remaining = remaining.slice(3);
  }
  groups.push(remaining);
  return groups.join(" ");
}

export function normalizeInternationalPhoneNumber(value) {
  if (!value || !isValidPhoneNumber(value)) return null;
  const parsed = parsePhoneNumber(value);
  if (!parsed) return null;
  return {
    e164: parsed.number,
    country: parsed.country,
    phoneCountryCode: `+${parsed.countryCallingCode}`,
    phoneNumber: parsed.nationalNumber,
  };
}
