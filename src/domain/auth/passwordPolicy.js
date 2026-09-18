export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 72;

const COMMON_PASSWORDS = new Set([
  "123456789012",
  "qwerty123456",
  "password123!",
  "password1234!",
  "contrasena123!",
  "contraseña123!",
  "admin123456!",
  "chris123456!",
]);

export function passwordPolicyChecks(value = "") {
  const password = String(value);
  return [
    { id: "length", label: "Entre 12 y 72 caracteres", valid: password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH },
    { id: "lower", label: "Una letra minúscula", valid: /\p{Ll}/u.test(password) },
    { id: "upper", label: "Una letra mayúscula", valid: /\p{Lu}/u.test(password) },
    { id: "number", label: "Un número", valid: /\p{N}/u.test(password) },
    { id: "symbol", label: "Un símbolo, por ejemplo ! @ # $ . - _", valid: /[^\p{L}\p{N}\s]/u.test(password) },
    { id: "spaces", label: "Sin espacios", valid: password.length > 0 && !/\s/u.test(password) },
    { id: "common", label: "No ser una contraseña común", valid: password.length > 0 && !COMMON_PASSWORDS.has(password.toLocaleLowerCase("es")) },
  ];
}

export function validatePassword(value) {
  return passwordPolicyChecks(value).every((check) => check.valid)
    ? ""
    : "La contraseña no cumple todos los requisitos de seguridad.";
}
