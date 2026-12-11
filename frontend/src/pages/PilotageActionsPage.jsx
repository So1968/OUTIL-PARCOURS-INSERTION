import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { decodeCsv, parseCsv as parserCsv } from "../lib/csv";
import { analyserImportDossiers, completerSuiviSansEcraser } from "../lib/importDossiers";
import { readStorageJson as lireJson, removeStorageItem, writeStorageJson } from "../lib/storage";

const STORAGE_ROWS = "artag-pilotage-actions-rows-v1";
const STORAGE_ACTIONS = "artag-pilotage-actions-suivi-v1";
const STORAGE_DOCUMENTS = "artag-hub-documentaire-v1";

function valeur(row, noms) {
  for (const nom of noms) {
    if (row[nom]) return row[nom];
  }
  return "";
}

function normaliser(texte) {
  return String(texte || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function dateIsoDans(nbJours) {
  const date = new Date();
  date.setDate(date.getDate() + nbJours);
  return date.toISOString().slice(0, 10);
}

function joursAvant(dateIso) {
  if (!dateIso) return 999;
  const debut = new Date();
  debut.setHours(0, 0, 0, 0);
  const cible = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(cible.getTime())) return 999;
  return Math.round((cible.getTime() - debut.getTime()) / 86400000);
}

function idDossier(row, index) {
  return valeur(row, ["Numéro Insertis", "Numero Insertis", "N° Insertis", "N° dossier", "Numero dossier"]) || row.__id || `dossier-${index}`;
}

function prenom(row) {
  return String(row.Prénom || row.Prenom || row.PrenomUsuel || "").trim();
}

function nom(row) {
  return String(row.Nom || "").trim();
}

function affichageDossier(row, toutesLesLignes) {
  const p = prenom(row);
  const n = nom(row);

  if (!p && !n) return "Dossier";
  if (!p) return n.slice(0, 3);

  const doublons = toutesLesLignes.filter((item) => prenom(item).toLowerCase() === p.toLowerCase()).length;
  return doublons > 1 && n ? `${p} ${n.slice(0, 3)}` : p;
}

function actionVide() {
  return {
    priorite: "À qualifier",
    prochaineAction: "",
    echeance: "",
    vigilance: "À suivre",
    statut: "À faire",
    traceInsertis: "À prévoir",
    note: "",
  };
}

function tachesTypes(row) {
  const type = normaliser(valeur(row, ["Type d'accompagnement", "Type d’accompagnement", "Accompagnement"]));
  const intensite = normaliser(valeur(row, ["Intensité", "Intensite"]));
  const base = [
    "Appeler la personne",
    "Envoyer un SMS de rappel",
    "Prévoir / confirmer un rendez-vous",
    "Relancer les justificatifs",
    "Faire une trace Insertis",
  ];

  if (type.includes("activite") || type.includes("tns") || type.includes("micro") || type.includes("itineraire")) {
    base.push(
      "Faire un point activité / micro-entreprise",
      "Vérifier les déclarations CAF / RSA / DTR",
      "Vérifier statut, CA et démarches en cours",
      "Préparer une orientation création / activité",
    );
  } else {
    base.push(
      "Qualifier la situation globale",
      "Évaluer l’autonomie administrative",
      "Identifier les freins principaux",
      "Préparer une orientation partenaire",
    );
  }

  if (intensite.includes("renforce") || intensite.includes("intensif")) {
    base.unshift("Reprendre rapidement le dossier");
  }

  base.push("Reporter / mettre en attente", "Autre action à préciser");
  return [...new Set(base)];
}

function propositionAutomatique(row) {
  const type = normaliser(valeur(row, ["Type d'accompagnement", "Type d’accompagnement", "Accompagnement"]));
  const intensite = normaliser(valeur(row, ["Intensité", "Intensite"]));
  const ville = valeur(row, ["Ville", "Commune"]);
  const telephone = valeur(row, ["Téléphone mobile", "Telephone mobile", "Téléphone fixe", "Telephone fixe"]);
  const email = valeur(row, ["Email", "Mail", "Courriel"]);

  let priorite = "Priorité 3";
  let vigilance = "À suivre";
  let echeance = dateIsoDans(14);

  if (intensite.includes("renforce") || intensite.includes("intensif")) {
    priorite = "Priorité 2";
    vigilance = "Importante";
    echeance = dateIsoDans(7);
  }

  const actions = [];

  if (!telephone && !email) {
    actions.push("- Vérifier les coordonnées de contact");
    priorite = "Priorité 2";
    vigilance = "Importante";
    echeance = dateIsoDans(7);
  }

  if (type.includes("activite") || type.includes("tns") || type.includes("micro") || type.includes("itineraire")) {
    actions.push("- Faire un point activité / statut / démarches en cours");
    actions.push("- Vérifier les déclarations utiles CAF / RSA / activité");
    actions.push("- Identifier la prochaine étape réaliste du projet ou de l’activité");
  } else {
    actions.push("- Qualifier la situation globale");
    actions.push("- Identifier les freins principaux et le niveau d’autonomie");
    actions.push("- Prévoir ou confirmer un rendez-vous");
  }

  actions.push("- Faire une trace Insertis après qualification");
  if (ville) actions.push(`- Vérifier si un relais local est utile sur ${ville}`);

  return {
    priorite,
    prochaineAction: actions.join("\n"),
    echeance,
    vigilance,
    statut: "À faire",
    traceInsertis: "À prévoir",
    note: "Prérempli automatiquement à partir de l’export Insertis. À ajuster après lecture du dossier.",
  };
}

function dejaTravaille(action) {
  if (!action) return false;
  const base = actionVide();
  return (
    Boolean(action.prochaineAction) ||
    Boolean(action.echeance) ||
    Boolean(action.note) ||
    action.priorite !== base.priorite ||
    action.vigilance !== base.vigilance ||
    action.statut !== base.statut ||
    action.traceInsertis !== base.traceInsertis
  );
}

function infosUrgence(action) {
  const raisons = [];
  let score = 0;

  if (action.statut === "Fait") {
    return { score: -100, categorie: "Terminé / sorti de la file", couleur: "sorti", raisons: ["Action marquée comme faite"] };
  }
  if (action.statut === "Reporté") {
    return { score: -50, categorie: "En attente / reporté", couleur: "attente", raisons: ["Dossier reporté"] };
  }

  if (action.priorite === "Priorité 1") {
    score += 80;
    raisons.push("priorité 1");
  } else if (action.priorite === "Priorité 2") {
    score += 50;
    raisons.push("priorité 2");
  } else if (action.priorite === "Priorité 3") {
    score += 25;
    raisons.push("priorité 3");
  } else {
    score += 10;
    raisons.push("priorité à qualifier");
  }

  if (action.vigilance === "Urgente") {
    score += 90;
    raisons.push("vigilance urgente");
  } else if (action.vigilance === "Importante") {
    score += 55;
    raisons.push("vigilance importante");
  } else if (action.vigilance === "À suivre") {
    score += 20;
    raisons.push("vigilance à suivre");
  }

  const jours = joursAvant(action.echeance);
  if (jours < 0) {
    score += 100;
    raisons.push("échéance dépassée");
  } else if (jours === 0) {
    score += 85;
    raisons.push("échéance aujourd’hui");
  } else if (jours === 1) {
    score += 70;
    raisons.push("échéance demain");
  } else if (jours <= 3) {
    score += 55;
    raisons.push("échéance sous 3 jours");
  } else if (jours <= 7) {
    score += 35;
    raisons.push("échéance cette semaine");
  } else if (jours <= 14) {
    score += 15;
    raisons.push("échéance à 15 jours");
  }

  if (action.statut === "À faire") {
    score += 25;
    raisons.push("action à faire");
  }
  if (action.statut === "En cours") {
    score += 15;
    raisons.push("action en cours");
  }
  if (action.statut === "En attente") {
    score += 5;
    raisons.push("en attente");
  }
  if (action.traceInsertis === "À faire") {
    score += 20;
    raisons.push("trace Insertis à faire");
  } else if (action.traceInsertis === "À prévoir") {
    score += 10;
    raisons.push("trace Insertis à prévoir");
  }

  if (score >= 165) return { score, categorie: "À traiter en premier", couleur: "urgent", raisons };
  if (score >= 110) return { score, categorie: "À traiter rapidement", couleur: "important", raisons };
  if (score >= 60) return { score, categorie: "À suivre cette semaine", couleur: "semaine", raisons };
  return { score, categorie: "À garder dans le radar", couleur: "suivi", raisons };
}

function libelleDelai(echeance) {
  const jours = joursAvant(echeance);
  if (!echeance) return "Sans échéance";
  if (jours < 0) return `En retard de ${Math.abs(jours)} j`;
  if (jours === 0) return "Aujourd’hui";
  if (jours === 1) return "Demain";
  if (jours <= 7) return `Dans ${jours} j`;
  return echeance;
}

function premierElementAction(texte) {
  const ligne = String(texte || "")
    .split(/\n+/)
    .map((item) => item.replace(/^[-•]\s*/, "").trim())
    .find(Boolean);
  return ligne || "Action à préciser";
}

function synthese(rows, actions) {
  const entrees = rows.map((row, index) => {
    const id = idDossier(row, index);
    const action = { ...actionVide(), ...(actions[id] || {}) };
    return { row, id, action, urgence: infosUrgence(action) };
  }).sort((a, b) => b.urgence.score - a.urgence.score);

  const lignes = ["Pilotage actions — file active dynamique", "", `Nombre de dossiers : ${rows.length}`, ""];

  entrees.forEach((entree, rang) => {
    const { row, action, urgence } = entree;
    lignes.push(`${rang + 1}. ${affichageDossier(row, rows)} — ${valeur(row, ["Numéro Insertis", "Numero Insertis"]) || "sans numéro"}`);
    lignes.push(`- Rang dans la file : ${rang + 1} / Score urgence : ${urgence.score}`);
    lignes.push(`- Catégorie : ${urgence.categorie}`);
    lignes.push(`- Ville : ${valeur(row, ["Ville", "Commune"]) || "à préciser"} / CLI : ${row.CLI || "à préciser"}`);
    lignes.push(`- Priorité : ${action.priorite}`);
    lignes.push(`- Échéance : ${action.echeance || "à préciser"} / Vigilance : ${action.vigilance}`);
    lignes.push(`- Statut : ${action.statut} / Trace Insertis : ${action.traceInsertis}`);
    lignes.push(`- Action utile : ${premierElementAction(action.prochaineAction)}`);
    lignes.push(`- Pourquoi ce rang : ${urgence.raisons.join(", ") || "à qualifier"}`);
    if (action.note) lignes.push(`- Note : ${action.note}`);
    lignes.push("");
  });

  return lignes.join("\n");
}

const s = {
  page: { minHeight: "100vh", background: "#111827", color: "#E5E7EB", padding: "24px 22px 56px", fontFamily: "Arial, system-ui, sans-serif" },
  wrap: { maxWidth: "1420px", margin: "0 auto" },
  header: { display: "flex", justifyContent: "space-between", gap: "20px", alignItems: "flex-start", marginBottom: "18px" },
  label: { margin: "0 0 6px", color: "#A7F3D0", fontSize: "11px", fontWeight: 900, letterSpacing: "0.12em", textTransform: "uppercase" },
  h1: { margin: 0, color: "#F9FAFB", fontSize: "30px", lineHeight: 1.1 },
  h2: { margin: "0 0 10px", color: "#F9FAFB", fontSize: "20px", lineHeight: 1.2 },
  h3: { margin: "0 0 8px", color: "#F9FAFB", fontSize: "17px", lineHeight: 1.2 },
  intro: { margin: "8px 0 0", color: "#CBD5E1", fontSize: "15px", lineHeight: 1.45, maxWidth: "980px" },
  card: { background: "#1F2937", border: "1px solid #374151", borderRadius: "18px", padding: "18px", marginBottom: "14px", boxShadow: "0 10px 24px rgba(0,0,0,0.24)" },
  board: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px", marginBottom: "14px" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" },
  lane: { background: "#0F172A", border: "1px solid #374151", borderRadius: "18px", padding: "14px", minHeight: "180px" },
  kpi: { background: "#111827", border: "1px solid #374151", borderRadius: "16px", padding: "13px", color: "#E5E7EB" },
  kpiActif: { outline: "3px solid #34D399" },
  kpiNumber: { margin: 0, fontSize: "25px", fontWeight: 900, color: "#F9FAFB" },
  kpiLabel: { margin: "4px 0 0", fontSize: "12px", color: "#CBD5E1", fontWeight: 800 },
  input: { width: "100%", boxSizing: "border-box", border: "1px solid #4B5563", borderRadius: "10px", padding: "8px 10px", fontSize: "14px", background: "#0F172A", color: "#F9FAFB" },
  textarea: { width: "100%", boxSizing: "border-box", border: "1px solid #4B5563", borderRadius: "10px", padding: "8px 10px", fontSize: "14px", lineHeight: 1.35, background: "#0F172A", color: "#F9FAFB", minHeight: "76px" },
  actions: { display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "12px" },
  button: { border: "1px solid #4B5563", borderRadius: "999px", minHeight: "34px", padding: "7px 12px", background: "#111827", color: "#E5E7EB", fontWeight: 800, cursor: "pointer" },
  mainButton: { border: "1px solid #10B981", borderRadius: "999px", minHeight: "34px", padding: "7px 12px", background: "#10B981", color: "#062015", fontWeight: 900, cursor: "pointer" },
  link: { display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: "32px", padding: "7px 12px", borderRadius: "999px", background: "#0F172A", color: "#A7F3D0", textDecoration: "none", fontWeight: 900, border: "1px solid #374151", marginTop: "8px" },
  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "separate", borderSpacing: "0 9px" },
  th: { textAlign: "left", fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.08em", padding: "0 8px" },
  td: { background: "#111827", borderTop: "1px solid #374151", borderBottom: "1px solid #374151", padding: "9px 8px", verticalAlign: "top", fontSize: "13px", color: "#E5E7EB" },
  tdFirst: { background: "#111827", borderTop: "1px solid #374151", borderBottom: "1px solid #374151", borderLeft: "1px solid #374151", borderTopLeftRadius: "14px", borderBottomLeftRadius: "14px", padding: "9px 8px", verticalAlign: "top", fontSize: "13px", minWidth: "180px", color: "#E5E7EB" },
  tdLast: { background: "#111827", borderTop: "1px solid #374151", borderBottom: "1px solid #374151", borderRight: "1px solid #374151", borderTopRightRadius: "14px", borderBottomRightRadius: "14px", padding: "9px 8px", verticalAlign: "top", fontSize: "13px", minWidth: "140px", color: "#E5E7EB" },
  small: { display: "block", color: "#94A3B8", fontSize: "12px", lineHeight: 1.35, marginTop: "4px" },
  message: { color: "#A7F3D0", fontWeight: 900 },
  badge: { display: "inline-flex", alignItems: "center", borderRadius: "999px", padding: "4px 8px", fontSize: "11px", fontWeight: 900, background: "#064E3B", color: "#A7F3D0", marginRight: "6px", marginBottom: "5px" },
  urgent: { background: "#7F1D1D", color: "#FECACA" },
  important: { background: "#78350F", color: "#FDE68A" },
  semaine: { background: "#1E3A8A", color: "#BFDBFE" },
  suivi: { background: "#064E3B", color: "#A7F3D0" },
  attente: { background: "#374151", color: "#CBD5E1" },
  rank: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: "34px", height: "34px", borderRadius: "999px", background: "#10B981", color: "#062015", fontWeight: 900, marginRight: "10px" },
};

function libelleFiltre(filtre) {
  if (filtre === "Urgence") return "File active classée par urgence";
  if (filtre === "Actions") return "Actions à faire";
  if (filtre === "Urgentes") return "Vigilances urgentes";
  if (filtre === "Importantes") return "Vigilances importantes";
  if (filtre === "Traces") return "Traces Insertis à faire ou à prévoir";
  if (filtre === "Documents") return "Dossiers avec lien documentaire";
  return "Tous les dossiers";
}

function Badge({ children, type }) {
  const style = type === "urgent" ? s.urgent : type === "important" ? s.important : type === "semaine" ? s.semaine : type === "attente" ? s.attente : type === "suivi" ? s.suivi : {};
  return <span style={{ ...s.badge, ...style }}>{children}</span>;
}

export function PilotageActionsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState(() => lireJson(STORAGE_ROWS, []));
  const [actions, setActions] = useState(() => lireJson(STORAGE_ACTIONS, {}));
  const [documents] = useState(() => {
    const value = lireJson(STORAGE_DOCUMENTS, []);
    return Array.isArray(value) ? value : [];
  });
  const [recherche, setRecherche] = useState("");
  const [filtreVigilance, setFiltreVigilance] = useState("Toutes");
  const [filtreRapide, setFiltreRapide] = useState("Urgence");
  const [message, setMessage] = useState("");

  const entrees = useMemo(
    () => rows.map((row, index) => {
      const id = idDossier(row, index);
      const action = { ...actionVide(), ...(actions[id] || {}) };
      return { row, index, id, action, urgence: infosUrgence(action) };
    }),
    [rows, actions],
  );

  const entreesTriees = useMemo(
    () => [...entrees].sort((a, b) => {
      if (b.urgence.score !== a.urgence.score) return b.urgence.score - a.urgence.score;
      return affichageDossier(a.row, rows).localeCompare(affichageDossier(b.row, rows));
    }),
    [entrees, rows],
  );

  const entreesFiltrees = useMemo(() => {
    return entreesTriees.filter(({ row, id, action, urgence }) => {
      const texte = `${affichageDossier(row, rows)} ${valeur(row, ["Numéro Insertis", "Numero Insertis"])} ${row.Ville || ""} ${row.CLI || ""}`.toLowerCase();
      const okRecherche = texte.includes(recherche.toLowerCase());
      const okVigilance = filtreVigilance === "Toutes" || action.vigilance === filtreVigilance;
      const okRapide =
        filtreRapide === "Tous" ||
        filtreRapide === "Urgence" ||
        (filtreRapide === "Actions" && action.statut === "À faire") ||
        (filtreRapide === "Urgentes" && (action.vigilance === "Urgente" || urgence.couleur === "urgent")) ||
        (filtreRapide === "Importantes" && action.vigilance === "Importante") ||
        (filtreRapide === "Traces" && ["À faire", "À prévoir"].includes(action.traceInsertis)) ||
        (filtreRapide === "Documents" && documents.some((doc) => doc.dossierId === id));

      return okRecherche && okVigilance && okRapide;
    });
  }, [entreesTriees, rows, recherche, filtreVigilance, filtreRapide, documents]);

  const groupes = useMemo(() => {
    const base = {
      "À traiter en premier": [],
      "À traiter rapidement": [],
      "À suivre cette semaine": [],
      "À garder dans le radar": [],
    };
    entreesTriees.forEach((entree) => {
      if (base[entree.urgence.categorie]) base[entree.urgence.categorie].push(entree);
    });
    return base;
  }, [entreesTriees]);

  const kpis = useMemo(() => {
    const valeurs = entrees.map((entree) => entree.action);
    return {
      total: entrees.length,
      premier: groupes["À traiter en premier"].length,
      rapide: groupes["À traiter rapidement"].length,
      aFaire: valeurs.filter((action) => action.statut === "À faire").length,
      insertis: valeurs.filter((action) => ["À faire", "À prévoir"].includes(action.traceInsertis)).length,
      documents: documents.filter((doc) => doc.dossierId && entrees.some((entree) => entree.id === doc.dossierId)).length,
    };
  }, [entrees, groupes, documents]);

  const texteSynthese = useMemo(() => synthese(rows, actions), [rows, actions]);

  function enregistrer(nextActions) {
    if (!writeStorageJson(STORAGE_ACTIONS, nextActions)) {
      setMessage("Enregistrement impossible dans ce navigateur. Aucune sauvegarde confirmée.");
      return false;
    }
    setActions(nextActions);
    return true;
  }

  function enregistrerRows(nextRows, nextActions = actions) {
    // Sauvegarde au mieux sur deux clés : une transaction serveur reste nécessaire.
    if (!writeStorageJson(STORAGE_ROWS, nextRows)) {
      setMessage("Import non enregistré : stockage du navigateur indisponible.");
      return false;
    }
    if (!writeStorageJson(STORAGE_ACTIONS, nextActions)) {
      const restored = writeStorageJson(STORAGE_ROWS, rows);
      setMessage(restored
        ? "Import annulé : impossible de conserver les actions, ancienne liste rétablie."
        : "Échec partiel du stockage : ne continue pas à saisir, vérifie les données locales.");
      return false;
    }
    setRows(nextRows);
    setActions(nextActions);
    return true;
  }

  function importerCsv(event) {
    const fichier = event.target.files?.[0];
    if (!fichier) return;

    // La démonstration persiste dans le navigateur, sans coffre de données professionnelles.
    // Refuser avant lecture un fichier que l'utilisateur n'atteste pas être fictif.
    if (!window.confirm(
      "MODE DÉMONSTRATION — DONNÉES FICTIVES UNIQUEMENT.\n\n"
      + "Le CSV sera conservé dans le stockage local du navigateur, sans chiffrement applicatif. "
      + "N'importe aucun export nominatif Insertis ni dossier professionnel réel.\n\n"
      + "Confirmes-tu que ce fichier contient exclusivement des données fictives ?",
    )) {
      event.target.value = "";
      setMessage("Import annulé : aucun fichier n'a été lu. Utilise uniquement un CSV fictif.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      let lignes;
      try {
        lignes = parserCsv(decodeCsv(reader.result));
      } catch {
        setMessage("Encodage ou format CSV non reconnu. La file active reste inchangée.");
        return;
      }
      if (!lignes.length) {
        setMessage("CSV inexploitable. Utilise un fichier de démonstration fictif au format attendu.");
        return;
      }

      // Inclure les dossiers sortis de la file et les écrits rattachés,
      // pour ne pas rendre un historique inaccessible par changement de clé.
      const historicKeys = [
        ...Object.keys(actions),
        ...[
          "artag-pilotage-actions-journal-v1",
          "artag-pilotage-interventions-brouillons-v2",
          "artag-pilotage-autonomie-socle-v1",
          "artag-taches-entretien-demo-v1",
        ].flatMap(key => Object.keys(lireJson(key, {}) || {})),
        ...documents.map(doc => doc.dossierId),
      ];
      const controle = analyserImportDossiers(lignes, rows, historicKeys);
      if (!controle.ok) {
        setMessage(controle.message);
        return;
      }
      if (controle.missingFromImport > 0 && !window.confirm(
        `${controle.missingFromImport} dossier(s) de l'ancienne liste sont absents du nouveau CSV. `
        + "Ils ne seront plus visibles dans la file active (leurs actions restent conservées localement). Continuer ?",
      )) {
        setMessage("Import annulé : l'ancienne liste est conservée.");
        return;
      }

      // Garder les actions d'anciens dossiers pour permettre leur récupération
      // après un nouvel import. Aucune suppression silencieuse d'actions.
      const nextActions = completerSuiviSansEcraser(lignes, actions, { idDossier, actionVide, dejaTravaille, propositionAutomatique });

      if (!enregistrerRows(lignes, nextActions)) return;
      setMessage(`${lignes.length} dossiers importés (${controle.newInImport} nouveau(x), ${controle.missingFromImport} absent(s) du CSV). Actions préexistantes conservées.`);
    };

    reader.onerror = () => setMessage("Lecture du CSV impossible. La file active reste inchangée.");
    reader.readAsArrayBuffer(fichier);
  }

  function creerDossierManuel() {
    const p = window.prompt("Prénom ou repère du dossier ?", "Dossier test");
    if (p === null) return;
    const id = `manuel-${Date.now()}`;
    const row = {
      __id: id,
      Prénom: p.trim() || "Dossier test",
      Nom: "",
      "Numéro Insertis": id,
      Ville: "",
      CLI: "",
      CTM: "",
      "Type d’accompagnement": "Accompagnement global",
      Intensité: "À qualifier",
    };
    const nextRows = [row, ...rows];
    const nextActions = { ...actions, [id]: { ...actionVide(), prochaineAction: "- Qualifier la situation globale", echeance: dateIsoDans(7), priorite: "Priorité 2", vigilance: "À suivre" } };
    if (!enregistrerRows(nextRows, nextActions)) return;
    setMessage("Dossier manuel créé.");
    navigate(`/pilotage-actions/dossier/${encodeURIComponent(id)}`);
  }

  function updateAction(id, champ, valeurAction) {
    const next = {
      ...actions,
      [id]: {
        ...actionVide(),
        ...(actions[id] || {}),
        [champ]: valeurAction,
      },
    };
    if (enregistrer(next)) {
      setMessage("Modification enregistrée : la place dans la file se recalcule automatiquement.");
    }
  }

  function ajouterTache(id, tache) {
    if (!tache) return;
    const actionActuelle = { ...actionVide(), ...(actions[id] || {}) };
    const ancienne = actionActuelle.prochaineAction || "";
    const nouvelle = ancienne.trim() ? `${ancienne.trim()}\n- ${tache}` : `- ${tache}`;
    updateAction(id, "prochaineAction", nouvelle);
  }

  function marquerFait(id) {
    const actuelle = { ...actionVide(), ...(actions[id] || {}) };
    updateAction(id, "statut", actuelle.statut === "Fait" ? "À faire" : "Fait");
  }

  function automatiserLignesVides() {
    if (!rows.length) {
      setMessage("Importer un CSV ou créer un dossier manuel avant d’automatiser.");
      return;
    }
    const next = completerSuiviSansEcraser(rows, actions, { idDossier, actionVide, dejaTravaille, propositionAutomatique });
    if (enregistrer(next)) {
      setMessage("Les lignes vides ont été préremplies. La file se reclasse automatiquement.");
    }
  }

  function recalculerTouteLaFile() {
    if (!rows.length) {
      setMessage("Importer un CSV ou créer un dossier manuel avant de recalculer.");
      return;
    }
    const next = completerSuiviSansEcraser(rows, actions, { idDossier, actionVide, dejaTravaille, propositionAutomatique });
    if (enregistrer(next)) {
      setMessage("File reclassée : seules les lignes non travaillées ont été préremplies. Les suivis existants sont conservés.");
    }
  }

  async function copierSynthese() {
    try {
      await navigator.clipboard.writeText(texteSynthese);
      setMessage("Synthèse copiée.");
    } catch {
      setMessage("Copie impossible : utilise la zone de texte ou vérifie les autorisations du navigateur.");
    }
  }

  function telechargerSynthese() {
    const blob = new Blob([texteSynthese], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = `pilotage_actions_insertis_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    URL.revokeObjectURL(url);
    setMessage("Synthèse téléchargée.");
  }

  function effacerLocal() {
    if (!window.confirm("Effacer la liste importée et le suivi local ?")) return;
    const rowsRemoved = removeStorageItem(STORAGE_ROWS);
    const actionsRemoved = removeStorageItem(STORAGE_ACTIONS);
    if (!rowsRemoved || !actionsRemoved) {
      setMessage("Suppression incomplète : vérifie le stockage local avant de continuer.");
      return;
    }
    setRows([]);
    setActions({});
    setMessage("Données locales effacées.");
  }

  function CarteFile({ entree, rang }) {
    const { row, id, action, urgence } = entree;
    return (
      <article style={{ ...s.kpi, padding: "14px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
          <span style={s.rank}>{rang + 1}</span>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "10px", alignItems: "flex-start" }}>
              <div>
                <strong style={{ fontSize: "16px", color: "#F9FAFB" }}>{affichageDossier(row, rows)}</strong>
                <span style={s.small}>{valeur(row, ["Ville", "Commune"]) || "Ville ?"} · {row.CLI || "CLI ?"}</span>
              </div>
              <Badge type={urgence.couleur}>{libelleDelai(action.echeance)}</Badge>
            </div>
            <div style={{ marginTop: "10px" }}>
              <Badge type={urgence.couleur}>{urgence.categorie}</Badge>
              <Badge>score {urgence.score}</Badge>
            </div>
            <p style={{ margin: "10px 0 0", color: "#E5E7EB", lineHeight: 1.35, fontWeight: 800 }}>{premierElementAction(action.prochaineAction)}</p>
            <span style={s.small}>Remonte ici parce que : {urgence.raisons.slice(0, 3).join(", ") || "à qualifier"}</span>
            <div style={s.actions}>
              <Link style={s.link} to={`/pilotage-actions/dossier/${encodeURIComponent(id)}`}>Ouvrir</Link>
              <button type="button" style={s.button} onClick={() => marquerFait(id)}>{action.statut === "Fait" ? "Remettre à faire" : "Marquer fait"}</button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <main style={s.page}>
      <div style={s.wrap}>
        <header style={s.header}>
          <div>
            <p style={s.label}>Poste de pilotage</p>
            <h1 style={s.h1}>File active dynamique</h1>
            <Link style={s.link} to="/pilotage-actions/suivi-parcours">Suivi des parcours</Link>
            <p style={s.intro}>
              Les personnes changent automatiquement de place selon l’urgence de traitement du dossier : priorité, vigilance, échéance, statut et trace Insertis.
            </p>
          </div>
        </header>

        <section style={s.card}>
          <div style={s.grid}>
            <label>
              <span style={s.small}>Importer un CSV fictif (démonstration)</span>
              <input style={s.input} type="file" accept=".csv,text/csv" onChange={importerCsv} />
            </label>
            <label>
              <span style={s.small}>Action automatique</span>
              <select
                style={s.input}
                value=""
                onChange={(event) => {
                  if (event.target.value === "vides") automatiserLignesVides();
                  if (event.target.value === "tout") recalculerTouteLaFile();
                  event.target.value = "";
                }}
              >
                <option value="">Choisir...</option>
                <option value="vides">Préremplir les lignes vides</option>
                <option value="tout">Reclasser sans écraser le suivi</option>
              </select>
            </label>
            <div>
              <span style={s.small}>Sans CSV / test</span>
              <button type="button" style={s.mainButton} onClick={creerDossierManuel}>Créer un dossier manuel</button>
            </div>
          </div>
          <p style={{ margin: "10px 0 0", color: "#94A3B8", fontSize: "13px" }}>
            MODE DÉMONSTRATION — DONNÉES FICTIVES UNIQUEMENT. Les saisies sont conservées dans le navigateur sans chiffrement applicatif. Ne charge jamais d'export nominatif Insertis ni de dossier réel, ici ou sur GitHub.
          </p>
          {message && <p style={s.message}>{message}</p>}
        </section>

        {rows.length === 0 ? (
          <section style={s.card}>
            <h2 style={s.h2}>Pour démarrer</h2>
            <p style={s.intro}>Importer uniquement un CSV entièrement fictif ou créer un dossier manuel de test. Aucun export réel d'Insertis ne doit être chargé dans cette démonstration.</p>
          </section>
        ) : (
          <>
            <section style={s.grid}>
              {[
                ["Urgence", kpis.total, "File active classée"],
                ["Urgentes", kpis.premier, "À traiter en premier"],
                ["Importantes", kpis.rapide, "À traiter rapidement"],
                ["Actions", kpis.aFaire, "Actions à faire"],
                ["Traces", kpis.insertis, "Traces Insertis"],
                ["Documents", kpis.documents, "Dossiers documentaires liés"],
              ].map(([filtre, nombre, libelle]) => (
                <button
                  type="button"
                  key={filtre}
                  style={{ ...s.kpi, ...(filtreRapide === filtre ? s.kpiActif : {}), textAlign: "left", cursor: "pointer" }}
                  onClick={() => setFiltreRapide(filtre)}
                >
                  <p style={s.kpiNumber}>{nombre}</p>
                  <p style={s.kpiLabel}>{libelle}</p>
                </button>
              ))}
            </section>

            <section style={s.card}>
              <p style={s.label}>Vision de la file active</p>
              <h2 style={s.h2}>Les dossiers montent ou descendent selon le degré d’urgence</h2>
              <p style={s.intro}>Le rang 1 est le dossier à regarder en premier. Quand tu modifies une échéance, une vigilance, une priorité ou un statut, la file se réorganise seule.</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "12px", marginTop: "14px" }}>
                {Object.entries(groupes).map(([titre, liste]) => (
                  <div key={titre} style={s.lane}>
                    <h3 style={s.h3}>{titre}</h3>
                    {liste.length ? liste.slice(0, 6).map((entree) => (
                      <CarteFile key={entree.id} entree={entree} rang={entreesTriees.findIndex((item) => item.id === entree.id)} />
                    )) : <p style={s.intro}>Aucun dossier ici.</p>}
                  </div>
                ))}
              </div>
            </section>

            <section style={s.card}>
              <div style={s.grid}>
                <label>
                  <span style={s.small}>Recherche prénom / ville / numéro</span>
                  <input style={s.input} value={recherche} onChange={(event) => setRecherche(event.target.value)} placeholder="Taper un prénom, une ville, un numéro..." />
                </label>
                <label>
                  <span style={s.small}>Filtre vigilance</span>
                  <select style={s.input} value={filtreVigilance} onChange={(event) => setFiltreVigilance(event.target.value)}>
                    <option>Toutes</option>
                    <option>Faible</option>
                    <option>À suivre</option>
                    <option>Importante</option>
                    <option>Urgente</option>
                  </select>
                </label>
              </div>
              {filtreRapide !== "Tous" && (
                <p style={s.intro}>Affichage en cours : <strong>{libelleFiltre(filtreRapide)}</strong>. <button type="button" style={s.button} onClick={() => setFiltreRapide("Tous")}>Tout afficher</button></p>
              )}
            </section>

            <section style={s.card}>
              <h2 style={s.h2}>Classement complet de la file</h2>
              <div style={s.tableWrap}>
                <table style={s.table}>
                  <thead>
                    <tr>
                      <th style={s.th}>Rang</th>
                      <th style={s.th}>Dossier</th>
                      <th style={s.th}>Pourquoi ici</th>
                      <th style={s.th}>À faire</th>
                      <th style={s.th}>Échéance</th>
                      <th style={s.th}>Priorité</th>
                      <th style={s.th}>Vigilance</th>
                      <th style={s.th}>Statut</th>
                      <th style={s.th}>Trace</th>
                      <th style={s.th}>Accès</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entreesFiltrees.map(({ row, id, action, urgence }) => {
                      const rang = entreesTriees.findIndex((entree) => entree.id === id) + 1;
                      return (
                        <tr key={id}>
                          <td style={s.tdFirst}><span style={s.rank}>{rang}</span><span style={s.small}>score {urgence.score}</span></td>
                          <td style={s.td}>
                            <strong>{affichageDossier(row, rows)}</strong>
                            <span style={s.small}>{valeur(row, ["Numéro Insertis", "Numero Insertis"])}</span>
                            <span style={s.small}>{valeur(row, ["Ville", "Commune"]) || "Ville ?"} · {row.CLI || "CLI ?"}</span>
                          </td>
                          <td style={s.td}>
                            <Badge type={urgence.couleur}>{urgence.categorie}</Badge>
                            <span style={s.small}>{urgence.raisons.join(", ") || "à qualifier"}</span>
                          </td>
                          <td style={s.td}>
                            <textarea style={s.textarea} value={action.prochaineAction} onChange={(event) => updateAction(id, "prochaineAction", event.target.value)} />
                            <select style={{ ...s.input, marginTop: "8px" }} value="" onChange={(event) => { ajouterTache(id, event.target.value); event.target.value = ""; }}>
                              <option value="">Ajouter une tâche...</option>
                              {tachesTypes(row).map((tache) => <option key={tache} value={tache}>{tache}</option>)}
                            </select>
                          </td>
                          <td style={s.td}>
                            <strong>{libelleDelai(action.echeance)}</strong>
                            <input style={{ ...s.input, marginTop: "8px" }} type="date" value={action.echeance} onChange={(event) => updateAction(id, "echeance", event.target.value)} />
                          </td>
                          <td style={s.td}>
                            <select style={s.input} value={action.priorite} onChange={(event) => updateAction(id, "priorite", event.target.value)}>
                              <option>À qualifier</option>
                              <option>Priorité 1</option>
                              <option>Priorité 2</option>
                              <option>Priorité 3</option>
                              <option>À reporter</option>
                            </select>
                          </td>
                          <td style={s.td}>
                            <select style={s.input} value={action.vigilance} onChange={(event) => updateAction(id, "vigilance", event.target.value)}>
                              <option>Faible</option>
                              <option>À suivre</option>
                              <option>Importante</option>
                              <option>Urgente</option>
                            </select>
                          </td>
                          <td style={s.td}>
                            <select style={s.input} value={action.statut} onChange={(event) => updateAction(id, "statut", event.target.value)}>
                              <option>À faire</option>
                              <option>En cours</option>
                              <option>En attente</option>
                              <option>Fait</option>
                              <option>Reporté</option>
                            </select>
                          </td>
                          <td style={s.td}>
                            <select style={s.input} value={action.traceInsertis} onChange={(event) => updateAction(id, "traceInsertis", event.target.value)}>
                              <option>À prévoir</option>
                              <option>À faire</option>
                              <option>Faite</option>
                              <option>Pas nécessaire</option>
                            </select>
                          </td>
                          <td style={s.tdLast}>
                            <Link style={s.link} to={`/pilotage-actions/dossier/${encodeURIComponent(id)}`}>Ouvrir dossier</Link>
                            {documents.some((doc) => doc.dossierId === id) ? (
                              <span style={{ ...s.badge, marginTop: "8px" }}>Documents liés</span>
                            ) : (
                              <span style={{ ...s.small, marginTop: "8px" }}>Documents à relier</span>
                            )}
                            <button type="button" style={{ ...s.button, marginTop: "8px" }} onClick={() => marquerFait(id)}>{action.statut === "Fait" ? "À refaire" : "Fait"}</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div style={s.actions}>
                <button style={s.mainButton} type="button" onClick={copierSynthese}>Copier synthèse</button>
                <button style={s.button} type="button" onClick={telechargerSynthese}>Télécharger synthèse</button>
                <button style={s.button} type="button" onClick={effacerLocal}>Effacer données locales</button>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
