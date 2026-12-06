import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { SuiviParcoursPage } from "./SuiviParcoursPage";

afterEach(()=>{cleanup();localStorage.clear();});
describe("page de suivi en démonstration",()=>{
  it("lit la file existante, filtre et ne modifie pas le stockage",()=>{
    const key="artag-pilotage-actions-rows-v1";
    const original=JSON.stringify([
      {"Numéro Insertis":"FICTIF-1",Prénom:"Exemple A",Intensité:"Classique"},
      {"Numéro Insertis":"FICTIF-2",Prénom:"Exemple B",Intensité:"Adaptée"}
    ]);
    localStorage.setItem(key,original);
    render(<MemoryRouter><SuiviParcoursPage/></MemoryRouter>);
    expect(screen.getByRole("link",{name:/Exemple A/})).toHaveAttribute("href","/pilotage-actions/dossier/FICTIF-1");
    fireEvent.change(screen.getByLabelText("Intensité"),{target:{value:"Adaptée"}});
    expect(screen.queryByRole("link",{name:/Exemple A/})).not.toBeInTheDocument();
    expect(screen.getByRole("link",{name:/Exemple B/})).toBeInTheDocument();
    expect(localStorage.getItem(key)).toBe(original);
  });
});
