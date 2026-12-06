import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BilanParcours, typePresentiel } from "./BilanParcours";

afterEach(cleanup);
const journal = [
  { id: "c", date: "2025-03-19", type: "Contact", texte: "Échange fictif" },
  { id: "b", date: "2025-03-10", type: typePresentiel, texte: "Entretien fictif" },
  { id: "a", date: "2025-02-01", type: typePresentiel, texte: "Avant le relais" },
];
function ouvrir(intensite, libelle = "Itinéraire activité") {
  const ajouter = vi.fn(() => "trace-fictive");
  render(<BilanParcours row={{ "Type d'accompagnement": libelle, Intensité: intensite }}
    journal={journal} ajouter={ajouter} styles={{}} />);
  fireEvent.change(screen.getByLabelText("Ma prise de relais"), {target: {value: "2025-03-01"}});
  fireEvent.change(screen.getByLabelText("Date du bilan"), {target: {value: "2025-03-20"}});
  return ajouter;
}

describe("Bilan de parcours en démonstration", () => {
  it("reprend le dernier présentiel depuis le relais et conserve la proposition séparée du rendez-vous convenu", () => {
    const ajouter = ouvrir("Classique");
    expect(screen.getByText("Parcours social")).toBeInTheDocument();
    expect(screen.getByText(/À proposer autour du 19.05.2025/)).toBeInTheDocument();
    expect(screen.queryByText("Avant le relais")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Où en est/), {target:{value:"Une démarche aboutie"}});
    fireEvent.change(screen.getByLabelText(/convient-il/), {target:{value:"Rythme à revoir"}});
    fireEvent.change(screen.getByLabelText(/Quelle prochaine/), {target:{value:"Reprendre le projet ensemble"}});
    fireEvent.change(screen.getByLabelText(/Date convenue/), {target:{value:"2025-05-14"}});
    fireEvent.click(screen.getByRole("button",{name:/Enregistrer le bilan/}));
    expect(ajouter).toHaveBeenCalledWith("Bilan de parcours",expect.any(String),"2025-03-20",{
      bilan:expect.objectContaining({relais:"2025-03-01",dernier:"2025-03-10",cible:"2025-05-19",confirmation:"2025-05-14",lecture:"Rythme à revoir"})
    });
  });
  it("laisse le délai adapté à convenir avec la personne", () => {
    ouvrir("Adaptée");
    expect(screen.queryByText(/À proposer autour du/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Intervalle indicatif/), {target:{value:"3"}});
    expect(screen.getByText(/À proposer autour du 31.03.2025/)).toBeInTheDocument();
  });
  it("propose sept semaines en socio-professionnel classique", () => {
    ouvrir("Classique", "Socio-professionnel RSA");
    expect(screen.getByText(/À proposer autour du 28.04.2025/)).toBeInTheDocument();
  });
});

describe("fiabilité de la saisie du bilan", () => {
  it("conserve la saisie si le journal refuse l'enregistrement", () => {
    const ajouter = ouvrir("Adaptée");
    ajouter.mockReturnValue(false);
    fireEvent.change(screen.getByLabelText(/Où en est/), {target:{value:"Situation fictive"}});
    fireEvent.change(screen.getByLabelText(/convient-il/), {target:{value:"Rythme à revoir"}});
    fireEvent.change(screen.getByLabelText(/Quelle prochaine/), {target:{value:"Action fictive"}});
    fireEvent.click(screen.getByRole("button",{name:/Enregistrer le bilan/}));
    expect(screen.getByRole("status")).toHaveTextContent(/Enregistrement impossible/);
    expect(screen.getByLabelText(/Où en est/)).toHaveValue("Situation fictive");
  });

  it("présente explicitement le rythme comme une hypothèse non réglementaire", () => {
    ouvrir("Classique");
    expect(screen.getByText(/Hypothèse de planning modifiable/)).toBeInTheDocument();
    expect(screen.getByText(/Correspondance de travail à valider/)).toBeInTheDocument();
  });
});
