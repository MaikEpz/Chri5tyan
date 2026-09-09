import { createContext, useContext } from "react";

export const FormValidationContext = createContext({ errors: {}, prefix: "field" });
export function useFieldValidation(name) {
  const { errors, prefix } = useContext(FormValidationContext);
  return { error: errors[name], errorId: `${prefix}-${name}-error` };
}
