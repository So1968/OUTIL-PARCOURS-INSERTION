import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import App from "./App";

const key = "artag-prototype-current-role";

function ouvrir(role, path) {
  localStorage.setItem(key, role);
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it.each([
  ["direction", "régulation direction", "lecture gouvernance"],
  ["gouvernance-ca", "lecture gouvernance", "régulation direction"],
])("limite la porte Direction au profil %s", async (role, permis, interdit) => {
  ouvrir(role, "/direction");
  await screen.findByRole("link", { name: new RegExp(permis) });
  expect(screen.queryByRole("link", { name: new RegExp(interdit) })).not.toBeInTheDocument();
});

it.each([
  ["gouvernance-ca", "/direction/regulation"],
  ["direction", "/direction/gouvernance"],
  ["accueil", "/parcours-social-socio-professionnel/socle"],
])("refuse aussi l'adresse directe à %s sur %s", async (role, path) => {
  ouvrir(role, path);
  await screen.findByRole("heading", { name: "Cet espace n’est pas ouvert à ce profil." });
  expect(localStorage.getItem(key)).toBe(role);
});

it.each(["administrateur", "mode-demonstration"])("préserve les deux accès et le profil %s", async role => {
  ouvrir(role, "/direction");
  const lien = await screen.findByRole("link", { name: /lecture gouvernance/ });
  expect(screen.getByRole("link", { name: /régulation direction/ })).toBeInTheDocument();
  fireEvent.click(lien);
  await screen.findByRole("heading", { level: 1, name: /Gouvernance/ });
  expect(screen.getByLabelText("Changer de profil")).toHaveValue(role);
  expect(localStorage.getItem(key)).toBe(role);
});

it.each(["accueil", "relais-logement-habitat", "professionnelle-appui-tns", "direction"])(
  "conserve le profil %s lors de la reprise du dossier", async role => {
    ouvrir(role, "/continuite-service");
    const liens = await screen.findAllByRole("link", { name: "Reprendre les éléments utiles" });
    fireEvent.click(liens[0]);
    await screen.findByRole("heading", { name: "Dossier partagé / continuité" });
    expect(screen.getByLabelText("Changer de profil")).toHaveValue(role);
    expect(localStorage.getItem(key)).toBe(role);
    expect(document.querySelector('a[href$="/socle"]')).toBeNull();
  },
);

it.each([
  ["accueil", false, false],
  ["professionnelle-appui-tns", false, true],
  ["professionnelle", true, true],
])("adapte les sorties du rendez-vous au profil %s", async (role, dossier, tns) => {
  ouvrir(role, "/parcours-social-socio-professionnel/dossier/rendez-vous");
  await screen.findByRole("link", { name: dossier ? "Retour dossier" : "Retour à la continuité de service" });
  expect(Boolean(screen.queryByRole("link", { name: "Aller au diagnostic TNS" }))).toBe(tns);
});
