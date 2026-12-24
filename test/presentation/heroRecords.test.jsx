import { cleanup, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it } from "vitest";
import { HeroContext, useHeroRecords } from "../../src/presentation/components/hero/HeroContext.js";

afterEach(cleanup);

const LOCATIONS = [{ id: 1, name: "Hacienda", imageUrl: "a.webp" }];

function Page() {
  useHeroRecords(LOCATIONS, () => undefined);
  return null;
}

function Workspace({ section }) {
  const [hero, setHero] = useState(null);
  return (
    <HeroContext.Provider value={setHero}>
      <p data-testid="hero">{hero?.items.map((item) => item.label).join() ?? "vacío"}</p>
      {section === "locations" && <Page />}
    </HeroContext.Provider>
  );
}

it("retira el índice de la portada cuando la página se cierra por cualquier vía", () => {
  const view = render(<Workspace section="locations" />);
  expect(screen.getByTestId("hero").textContent).toBe("Hacienda");
  view.rerender(<Workspace section="casting" />);
  expect(screen.getByTestId("hero").textContent).toBe("vacío");
  view.rerender(<Workspace section="locations" />);
  expect(screen.getByTestId("hero").textContent).toBe("Hacienda");
});
