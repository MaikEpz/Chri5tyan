import { forwardRef, useEffect, useState } from "react";
import { getMotion } from "../../motion.js";
import { MorphImage } from "./MorphImage.jsx";

const ADVANCE_MS = 6500;

export const SectionHero = forwardRef(function SectionHero({ cover, hero, paused }, mediaRef) {
  const items = hero?.items ?? [];
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => { setIndex(0); setHeld(false); }, [cover]);
  useEffect(() => {
    if (items.length < 2 || held || paused || getMotion() !== "full") return undefined;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % items.length), ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [held, items.length, paused]);

  const image = !paused && items[index]?.image ? items[index].image : cover;
  return (
    <>
      <div ref={mediaRef} className="section-hero-media" aria-hidden="true">
        <MorphImage src={image} shade={0.72} />
      </div>
      {items.length > 0 && (
        <ol className="section-hero-index" aria-label="Destacados" onPointerLeave={() => setHeld(false)}>
          {items.map((item, itemIndex) => (
            <li key={item.id}>
              <button
                type="button"
                data-active={itemIndex === index}
                aria-label={`Abrir ${item.label}`}
                onPointerEnter={() => { setHeld(true); setIndex(itemIndex); }}
                onFocus={() => { setHeld(true); setIndex(itemIndex); }}
                onBlur={() => setHeld(false)}
                onClick={() => hero.onSelect?.(item)}
              >
                <span>{item.label}</span>
                <small>{item.meta}</small>
              </button>
            </li>
          ))}
        </ol>
      )}
    </>
  );
});
