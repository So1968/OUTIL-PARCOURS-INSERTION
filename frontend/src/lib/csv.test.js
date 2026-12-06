import { describe, expect, it } from "vitest";
import { decodeCsv, parseCsv } from "./csv";

describe("import CSV Insertis", () => {
  it("détecte le point-virgule et retire le BOM", () => {
    const rows = parseCsv("\uFEFFPrénom;Nom;Ville\r\nSofia;de los Rios;Lyon");

    expect(rows).toEqual([{ Prénom: "Sofia", Nom: "de los Rios", Ville: "Lyon" }]);
  });

  it("conserve les séparateurs et retours à la ligne dans les cellules citées", () => {
    const rows = parseCsv('Prénom,Note\nSofia,"Premier contact, puis\nrelance"');

    expect(rows).toEqual([{ Prénom: "Sofia", Note: "Premier contact, puis\nrelance" }]);
  });

  it("gère les guillemets doublés", () => {
    const rows = parseCsv('Nom;Note\nTest;"Elle dit ""oui"""');

    expect(rows[0].Note).toBe('Elle dit "oui"');
  });

  it("ignore un fichier sans ligne de données", () => {
    expect(parseCsv("Prénom;Nom")).toEqual([]);
  });
});

describe("encodage des exports fictifs", () => {
  it("conserve les accents en UTF-8, avec ou sans BOM", () => {
    const texte = "Numéro Insertis;Prénom\nA-1;Été";
    for (const prefixe of ["", "\uFEFF"]) {
      expect(parseCsv(decodeCsv(new TextEncoder().encode(prefixe + texte)))).toEqual([
        { "Numéro Insertis": "A-1", Prénom: "Été" },
      ]);
    }
  });

  it("lit un fichier Windows-1252", () => {
    const bytes = Uint8Array.from([..."Prénom;Note\nÉté;Fictif"].map(char => char.charCodeAt(0)));
    expect(parseCsv(decodeCsv(bytes))).toEqual([{ Prénom: "Été", Note: "Fictif" }]);
  });

  it("refuse un BOM UTF-8 suivi de données invalides et un fichier contenant des octets nuls", () => {
    expect(() => decodeCsv(Uint8Array.of(0xef, 0xbb, 0xbf, 0xff))).toThrow();
    expect(() => decodeCsv(Uint8Array.of(65, 0, 66))).toThrow();
    expect(parseCsv('Nom;Note\nFictif;"texte non fermé')).toEqual([]);
  });
});
