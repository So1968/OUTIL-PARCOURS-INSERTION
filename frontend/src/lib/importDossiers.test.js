import { describe, expect, it } from "vitest";
import { analyserImportDossiers, identifiantImport, completerSuiviSansEcraser } from "./importDossiers";

const dossier = (id) => ({ "Numéro Insertis": id, Nom: "FICTIF", Prénom: "Exemple" });

describe("import de la file active (données fictives)", () => {
  it("identifie les variantes connues d'un numéro de dossier", () => {
    expect(identifiantImport({ "N° dossier": " A-12 " })).toBe("A-12");
    expect(identifiantImport({ Nom: "EXEMPLE" })).toBe("");
  });

  it("refuse les imports sans identifiant métier", () => {
    const result = analyserImportDossiers([dossier("A-1"), { Nom: "FICTIF" }]);
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/sans numéro/);
  });

  it("refuse les doublons dans un fichier CSV", () => {
    const result = analyserImportDossiers([dossier("123"), { "Numero dossier": "123" }]);
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/répété/);
  });

  it("refuse les doublons alphabétiques même avec variation de casse", () => {
    expect(analyserImportDossiers([dossier("ABC"), dossier("abc")]).ok).toBe(false);
  });

  it("n'alerte pas à tort lors d'un réimport identique", () => {
    expect(analyserImportDossiers([dossier("A-1"), dossier("A-2")], [dossier("A-2"), dossier("A-1")])).toMatchObject({
      ok: true, total: 2, missingFromImport: 0, newInImport: 0, alreadyPresent: 2,
    });
  });

  it("compte les dossiers absents avant de les retirer de la liste affichée", () => {
    expect(analyserImportDossiers([dossier("A-2"), dossier("A-3")], [dossier("A-1"), dossier("A-2")])).toMatchObject({
      ok: true, missingFromImport: 1, newInImport: 1, alreadyPresent: 1,
    });
  });

  it("refuse un fichier vide et ne modifie jamais les tableaux fournis", () => {
    const rows = [dossier("A-1")];
    const snapshot = JSON.stringify(rows);
    expect(analyserImportDossiers([]).ok).toBe(false);
    analyserImportDossiers(rows, [dossier("B-1")]);
    expect(JSON.stringify(rows)).toBe(snapshot);
  });
});

describe("continuité des clés de dossier", () => {
  it("refuse un changement de casse sans modifier les données existantes", () => {
    const previous = [dossier("ABC-1")];
    const snapshot = JSON.stringify(previous);
    expect(analyserImportDossiers([dossier("abc-1")], previous)).toMatchObject({ ok: false });
    expect(JSON.stringify(previous)).toBe(snapshot);
  });

  it("protège aussi les clés de dossiers absents de la file active", () => {
    expect(analyserImportDossiers([dossier("abc-1")], [], ["ABC-1"]).ok).toBe(false);
    expect(analyserImportDossiers([dossier("ABC-1")], [], ["ABC-1"]).ok).toBe(true);
    expect(analyserImportDossiers([dossier("ABC-1")], [], ["ABC-1", "abc-1"]).ok).toBe(false);
    expect(analyserImportDossiers([dossier("ABC-1")], [], [" ABC-1 "]).ok).toBe(false);
  });

  it("ne remplace ni un dossier travaillé sans action ni un historique absent de la file", () => {
    const actions = {
      "A-1": { statut: "Reporté", prochaineAction: "", note: "Note fictive" },
      "A-2": { statut: "Fait", prochaineAction: "Action fictive", echeance: "2026-12-10" },
      "A-4": { statut: "À faire", note: "Historique fictif" },
    };
    const snapshot = JSON.stringify(actions);
    const result = completerSuiviSansEcraser([dossier("A-1"), dossier("A-2"), dossier("A-3")], actions, {
      idDossier: identifiantImport,
      actionVide: () => ({ statut: "À faire", prochaineAction: "", note: "" }),
      dejaTravaille: (action) => action.statut !== "À faire" || Boolean(action.prochaineAction || action.note),
      propositionAutomatique: () => ({ statut: "À faire", prochaineAction: "Proposition fictive" }),
    });
    expect(result["A-1"]).toEqual(actions["A-1"]);
    expect(result["A-2"]).toEqual(actions["A-2"]);
    expect(result["A-4"]).toEqual(actions["A-4"]);
    expect(result["A-3"].prochaineAction).toBe("Proposition fictive");
    expect(JSON.stringify(actions)).toBe(snapshot);
  });
});
