import { identifiantImport } from "./importDossiers";

const PRESENTIEL = "Rendez-vous individuel en présentiel";
const BILAN = "Bilan de parcours";

function texte(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function dateSuiviValide(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T12:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function dateOuVide(value) {
  return dateSuiviValide(value) ? value : "";
}

function cleDossier(row) {
  // Pas de rapprochement par nom, indice de ligne ou casse.
  return identifiantImport(row);
}

function lectureDossier(row, id, journal, action, today) {
  const traces = (Array.isArray(journal) ? journal : []).filter(item =>
    item && dateSuiviValide(item.date) && item.date <= today
  );
  const dernierBilan = traces.filter(item => item.type === BILAN && item.bilan && typeof item.bilan === "object")
    .sort((a,b) => b.date.localeCompare(a.date) || texte(b.createdAt).localeCompare(texte(a.createdAt)))[0];
  const bilan = dernierBilan?.bilan || {};
  const dateBilan = dernierBilan?.date || "";
  const relais = dateOuVide(bilan.relais);
  const relaisValide = relais && relais <= dateBilan ? relais : "";
  const realises = traces.filter(item => item.type === PRESENTIEL && relaisValide && item.date >= relaisValide).map(item => item.date);
  const dernierDeclare = dateOuVide(bilan.dernier);
  if (relaisValide && dernierDeclare >= relaisValide && dernierDeclare <= dateBilan) realises.push(dernierDeclare);
  const dernierPresentiel = realises.sort().at(-1) || "";
  const parcours = texte(row["Type d'accompagnement"] || row["Type d’accompagnement"] || row.Accompagnement);
  const intensite = texte(row.Intensité || row.Intensite);
  const confirmation = dateOuVide(bilan.confirmation);
  const proposition = dateOuVide(bilan.cible);
  const repere = confirmation || proposition;
  const repereType = confirmation ? "Convenu" : proposition ? "Indicatif" : "";
  const parcoursChange = Boolean(dernierBilan && (texte(bilan.libelle) !== parcours || texte(bilan.intensite) !== intensite));
  let etat = "Bilan à renseigner";
  if (dernierBilan) {
    if (parcoursChange || (dernierPresentiel && dernierPresentiel > dateBilan) ||
        (repere && dernierPresentiel && dernierPresentiel >= repere)) etat = "Repère à actualiser";
    else if (!repere) etat = "Rythme ou date à convenir";
    else if (repere < today) etat = "Date passée à vérifier";
    else etat = confirmation ? "Date convenue" : "Proposition à confirmer";
  }
  return {
    id, nom: [texte(row.Prénom || row.Prenom || row.PrenomUsuel), texte(row.Nom).slice(0,3)].filter(Boolean).join(" ") || "Dossier fictif",
    parcours, intensite, relais: relaisValide, dateBilan, dernierPresentiel, repere, repereType, etat,
    appreciation: texte(bilan.lecture),
    action: texte(action?.prochaineAction) || texte(bilan.suite),
    sourceAction: texte(action?.prochaineAction) ? "File active" : texte(bilan.suite) ? "Dernier bilan" : "",
    echeanceAction: texte(action?.prochaineAction) ? dateOuVide(action?.echeance) : "",
    statutAction: texte(action?.statut),
  };
}

export function construireSuiviParcours(rows, journaux, actions, today) {
  if (!dateSuiviValide(today)) return { dossiers: [], ignores: 0 };
  const liste = Array.isArray(rows) ? rows : [];
  const ids = liste.map(cleDossier);
  const comptes = new Map();
  ids.forEach(id => {
    if (id) {
      const normalise = id.toLocaleUpperCase("fr-FR");
      comptes.set(normalise, (comptes.get(normalise) || 0) + 1);
    }
  });
  const dossiers = liste.flatMap((row,index) => {
    const id = ids[index];
    if (!id || comptes.get(id.toLocaleUpperCase("fr-FR")) !== 1) return [];
    return [lectureDossier(row,id,
      Object.hasOwn(journaux || {},id) ? journaux[id] : [],
      Object.hasOwn(actions || {},id) ? actions[id] : {}, today)];
  });
  return { dossiers, ignores: liste.length - dossiers.length };
}

export function filtrerSuiviParcours(dossiers, filtres) {
  const recherche = texte(filtres.recherche).toLocaleLowerCase("fr");
  return dossiers.filter(d =>
    (!filtres.parcours || d.parcours === filtres.parcours) &&
    (!filtres.intensite || d.intensite === filtres.intensite) &&
    (!filtres.etat || d.etat === filtres.etat) &&
    (!filtres.statut || d.statutAction === filtres.statut) &&
    (!recherche || [d.nom,d.id].some(value => value.toLocaleLowerCase("fr").includes(recherche)))
  );
}
