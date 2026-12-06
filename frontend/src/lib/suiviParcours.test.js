import { describe, expect, it } from "vitest";
import { construireSuiviParcours, filtrerSuiviParcours, dateSuiviValide } from "./suiviParcours";

const row = { "Numéro Insertis":"FICTIF-1", Prénom:"Exemple", Nom:"Fictif", "Type d’accompagnement":"Social", Intensité:"Classique" };
const today = "2026-12-06";
const trace = (date,type="Rendez-vous individuel en présentiel") => ({date,type});
const bilan = { type:"Bilan de parcours", date:"2026-12-01", bilan:{ relais:"2026-10-01", dernier:"2026-11-20", libelle:"Social", intensite:"Classique", cible:"2027-01-29", confirmation:"2026-12-15", lecture:"Poursuite du parcours", suite:"Démarche fictive" }};
function vue(journal=[], action={}, rows=[row]) {
  return construireSuiviParcours(rows,{"FICTIF-1":journal},{"FICTIF-1":action},today);
}
describe("lecture transversale fictive",()=>{
  it("n'invente aucun bilan, rythme ni date de relais",()=>{
    expect(vue([trace("2026-11-01")]).dossiers[0]).toMatchObject({dateBilan:"",relais:"",repere:"",dernierPresentiel:"",etat:"Bilan à renseigner"});
  });
  it("prend le bilan daté et distingue une date convenue de la proposition",()=>{
    const r=vue([bilan,trace("2026-09-10"),trace("2026-11-30","Contact"),trace("2026-12-07")]).dossiers[0];
    expect(r).toMatchObject({dateBilan:"2026-12-01",dernierPresentiel:"2026-11-20",repere:"2026-12-15",repereType:"Convenu",etat:"Date convenue"});
  });
  it("signale un nouveau présentiel après le bilan sans créer de rendez-vous",()=>{
    expect(vue([bilan,trace("2026-12-05")]).dossiers[0]).toMatchObject({dernierPresentiel:"2026-12-05",etat:"Repère à actualiser",repere:"2026-12-15"});
  });
  it("signale une intensité modifiée sans réécrire le bilan",()=>{
    expect(vue([bilan],{},[{...row,Intensité:"Adaptée"}]).dossiers[0].etat).toBe("Repère à actualiser");
  });
  it("ne qualifie pas une date passée d'absence",()=>{
    expect(vue([{...bilan,bilan:{...bilan.bilan,confirmation:"2026-12-03"}}]).dossiers[0].etat).toBe("Date passée à vérifier");
  });
  it("préserve l'action de la file active, sans modifier les sources",()=>{
    const action={prochaineAction:"Action fictive",echeance:"2026-12-10",statut:"Reporté"};
    const before=JSON.stringify([bilan,action]);
    expect(vue([bilan],action).dossiers[0]).toMatchObject({action:"Action fictive",sourceAction:"File active",echeanceAction:"2026-12-10",statutAction:"Reporté"});
    expect(JSON.stringify([bilan,action])).toBe(before);
  });
  it("exclut les clés ambiguës et les dossiers sans identifiant",()=>{
    expect(vue([],{},[row,{...row,"Numéro Insertis":"fictif-1"},{Nom:"Fictif"}])).toEqual({dossiers:[],ignores:3});
  });
  it("filtre avec les libellés originaux et vérifie les dates",()=>{
    const d=vue([bilan]).dossiers;
    expect(filtrerSuiviParcours(d,{parcours:"Social",recherche:"fictif-1"})).toHaveLength(1);
    expect(filtrerSuiviParcours(d,{intensite:"Adaptée"})).toEqual([]);
    expect(dateSuiviValide("2026-02-30")).toBe(false);
  });
});
