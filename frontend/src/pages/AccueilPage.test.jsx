import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import { RoleProvider } from "../auth/RoleContext";
import { AccueilPage } from "./AccueilPage";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it.each([
  ["professionnelle", true, true, true, false],
  ["professionnelle-appui-tns", false, true, true, false],
  ["accueil", false, false, true, false],
  ["relais-logement-habitat", false, false, true, false],
  ["direction", false, false, true, true],
  ["gouvernance-ca", false, false, false, true],
  ["administrateur", true, true, true, true],
  ["mode-demonstration", true, true, true, true],
])("accueil du profil %s", (role, parcours, tns, continuite, direction) => {
  localStorage.setItem("artag-prototype-current-role", role);
  render(<MemoryRouter><RoleProvider><AccueilPage /></RoleProvider></MemoryRouter>);
  const actions = screen.queryByRole("navigation", { name: "Actions principales" });
  expect(Boolean(actions)).toBe(parcours || tns);
  if (actions) {
    const liens = within(actions).getAllByRole("link");
    expect(liens).toHaveLength(Number(parcours) + Number(tns));
    if (parcours) {
      expect(liens[0]).toHaveAccessibleName("Parcours social socio-professionnel");
      expect(liens[0]).toHaveAttribute("href", "/parcours-social-socio-professionnel");
    }
    if (tns) expect(within(actions).getByRole("link", { name: "Appui TNS" }))
      .toHaveAttribute("href", "/accompagnement-global");
  }
  for (const [name, visible] of [
    ["Direction", direction], ["Continuité de service", continuite],
    ["Ouvrir la file active", tns], ["Ouvrir l’évaluation", tns],
  ]) expect(Boolean(screen.queryByRole("link", { name }))).toBe(visible);
  expect(screen.getByRole("img", { name: "ARTAG" })).toHaveAttribute("src", "/logo-artag.png");
  expect(screen.getByText(/Sofia de los Rios/)).toBeInTheDocument();
});
