import { fireEvent, screen } from "@testing-library/react";

export function fillCastingRequiredFields() {
  for (const [label, value] of Object.entries({
    "Nombre artístico": "Ana Luz", "Correo de contacto": "ana@example.com", "Edad": "28",
    "Estatura (cm)": "168", "Talla de pantalón": "28.5", "Talla de zapatos": "37.5",
    "Sobre mí": "Actriz y modelo", "Horarios disponibles": "Fines de semana", "Valor por jornada completa": "125",
  })) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  for (const label of ["Género", "Cultura", "Talla de camiseta", "Color de cabello", "Color de ojos", "Tono de piel", "Nivel de experiencia"]) {
    const control = screen.getByLabelText(label);
    fireEvent.change(control, { target: { value: [...control.options].find((option) => option.value)?.value } });
  }
  acceptCastingAuthorizations();
}

export function acceptCastingAuthorizations() {
  for (const name of [
    /Autorizo la publicación en el catálogo/,
    /Autorizo expresamente el tratamiento y publicación de género/,
    /Confirmo que tengo derechos o permisos sobre las fotografías/,
  ]) fireEvent.click(screen.getByRole("checkbox", { name }));
}
