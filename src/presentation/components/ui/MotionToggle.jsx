import { useEffect, useState } from "react";
import { getMotion, setMotion, subscribeMotion } from "../../motion.js";

export function MotionToggle({ className = "" }) {
  const [motion, setCurrent] = useState(getMotion);
  useEffect(() => subscribeMotion(() => setCurrent(getMotion())), []);
  const enabled = motion === "full";
  return (
    <button type="button" className={className} aria-pressed={enabled} onClick={() => setMotion(enabled ? "reduced" : "full")}>
      Animaciones: {enabled ? "sí" : "no"}
    </button>
  );
}
