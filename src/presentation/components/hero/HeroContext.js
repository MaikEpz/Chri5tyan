import { createContext, useContext, useEffect, useRef } from "react";

export const HeroContext = createContext(null);

function firstImage(record) {
  const image = record.coverImageUrl || record.images?.[0] || record.imageUrl;
  return typeof image === "string" ? image : image?.url;
}

/** Una pagina entrega aqui sus primeros registros y la portada los muestra como indice. */
export function useHeroRecords(records, onSelect) {
  const setHero = useContext(HeroContext);
  const selectRef = useRef(onSelect);
  const sentRef = useRef(false);
  selectRef.current = onSelect;

  useEffect(() => {
    if (!setHero || sentRef.current) return;
    const items = (records || []).map((record) => ({
      id: String(record.id),
      image: firstImage(record),
      label: record.artisticName || record.name,
      meta: record.cityName || record.category?.name || record.specialty || "",
      record,
    })).filter((item) => item.image && item.label).slice(0, 6);
    if (!items.length) return;
    sentRef.current = true;
    setHero({ items, onSelect: (item) => selectRef.current?.(item.record) });
  }, [records, setHero]);

  // Al salir de la pagina (menu, boton Atras o enlace) su indice no debe quedarse en la portada.
  useEffect(() => () => {
    if (!sentRef.current) return;
    sentRef.current = false;
    setHero?.(null);
  }, [setHero]);
}
