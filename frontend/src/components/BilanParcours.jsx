import { useState } from "react";

export const typePresentiel = "Rendez-vous individuel en présentiel";
const typeBilan = "Bilan de parcours";

function dateLocale(date) {
  return [String(date.getFullYear()).padStart(4, "0"), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function dateValide(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T12:00:00");
  return Number.isFinite(parsed.getTime()) && dateLocale(parsed) === value;
}

function afficherDate(date) {
  return date ? date.split("-").reverse().join("/") : "";
}

function parcoursAffiche(libelle) {
  switch (libelle.trim().toLocaleLowerCase("fr")) {
    case "itinéraire activité":
    case "parcours social":
    case "social": return "Parcours social";
    case "socio-professionnel":
    case "socio-professionnel rsa":
    case "parcours socioprofessionnel": return "Parcours socioprofessionnel";
    default: return "";
  }
}

export function BilanParcours({ row, journal, ajouter, styles: s }) {
  const aujourdHui = dateLocale(new Date());
  // Le journal de la fiche est trié par date de suivi puis par date de saisie.
  const precedent = journal.find(item => item.type === typeBilan && item.bilan)?.bilan;
  const [relais, setRelais] = useState(precedent?.relais || "");
  const [date, setDate] = useState(aujourdHui);
  const [situation, setSituation] = useState("");
  const [avis, setAvis] = useState("");
  const [suite, setSuite] = useState("");
  const [lecture, setLecture] = useState("");
  const [dernierSaisi, setDernierSaisi] = useState(precedent?.dernier || "");
  const [delai, setDelai] = useState(precedent?.intervalleChoisi || "");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const libelle = row["Type d'accompagnement"] || row["Type d’accompagnement"] || "";
  const intensite = row.Intensité || row.Intensite || "";
  const parcours = parcoursAffiche(libelle);
  const classique = intensite.trim().toLowerCase() === "classique";
  const correspondanceProvisoire = libelle.trim().toLocaleLowerCase("fr") === "itinéraire activité";
  const semaines = classique && parcours ? (parcours === "Parcours social" ? 10 : 7) : "";
  const rythme = delai || semaines;
  const traces = relais ? journal.filter(item => item.date >= relais && item.date <= date) : [];
  const dates = traces.filter(item => item.type === typePresentiel && dateValide(item.date)).map(item => item.date);
  if (dateValide(dernierSaisi) && dernierSaisi >= relais && dernierSaisi <= date) dates.push(dernierSaisi);
  const dernier = dates.sort().at(-1) || "";
  let cible = "";
  if (dateValide(relais) && dateValide(date) && relais <= date && dernier && Number.isInteger(Number(rythme)) && rythme > 0 && rythme <= 52) {
    const jour = new Date(dernier + "T12:00:00");
    jour.setDate(jour.getDate() + 7 * Number(rythme));
    cible = dateLocale(jour);
  }

  function enregistrer(event) {
    event.preventDefault();
    if (!dateValide(relais) || !dateValide(date) || relais > date || date > aujourdHui ||
        (dernierSaisi && (!dateValide(dernierSaisi) || dernierSaisi < relais || dernierSaisi > date)) ||
        (confirmation && (!dateValide(confirmation) || confirmation < date)) ||
        (delai && (!Number.isInteger(Number(delai)) || Number(delai) < 1 || Number(delai) > 52))) {
      setMessage("Vérifie les dates et l’intervalle indicatif avant l’enregistrement.");
      return;
    }
    if (!lecture || !situation.trim() || !suite.trim()) {
      setMessage("Précise la situation actuelle, l’appréciation du parcours et la prochaine démarche.");
      return;
    }
    const bilan = { relais, dernier, situation: situation.trim(), avis: avis.trim(), lecture, suite: suite.trim(),
      libelle, intensite, semaines: rythme, intervalleChoisi: delai, cible, confirmation };
    const texte = [
      "Prise de relais le " + afficherDate(relais),
      [libelle, intensite].filter(Boolean).join(" · "),
      "Situation actuelle — " + bilan.situation,
      bilan.avis && "Point de vue de la personne — " + bilan.avis,
      "Parcours — " + lecture,
      "Prochaine démarche — " + bilan.suite,
      cible && "Présentiel indicatif — " + afficherDate(cible),
      confirmation && "Rendez-vous convenu — " + afficherDate(confirmation),
    ].filter(Boolean).join("\n");
    if (ajouter(typeBilan, texte, date, { bilan })) {
      setMessage("Bilan daté ajouté au journal.");
      setSituation(""); setAvis(""); setSuite(""); setLecture(""); setConfirmation("");
    } else setMessage("Enregistrement impossible. Ta saisie reste disponible.");
  }

  return <section style={s.card} aria-label="Suivi du parcours Insertis">
    <p style={s.label}>Suivi du parcours Insertis</p>
    <h2 style={s.h2}>{parcours || libelle || "Parcours à préciser"}</h2>
    <p style={s.info}>Libellé Insertis : {libelle || "à renseigner"} · Intensité : {intensite || "à renseigner"}</p>
    {correspondanceProvisoire && <p style={s.info}>Correspondance de travail à valider : le libellé original Insertis reste la référence. Le rythme proposé n’est pas une obligation institutionnelle.</p>}
    {precedent && <div style={s.cardSoft}><strong>Dernier bilan enregistré</strong>
      <p>{precedent.situation}</p><p>{precedent.lecture} · {precedent.suite}</p>
      {precedent.confirmation && <p>Rendez-vous convenu lors de ce bilan : {afficherDate(precedent.confirmation)}</p>}
      {precedent.cible && !precedent.confirmation && <p>Présentiel proposé lors de ce bilan : {afficherDate(precedent.cible)}</p>}
    </div>}
    <form onSubmit={enregistrer}>
      <div style={s.grid}>
        <label style={s.field}>Ma prise de relais<input required type="date" style={s.input} value={relais} max={date} onChange={e => setRelais(e.target.value)} /></label>
        <label style={s.field}>Date du bilan<input required type="date" style={s.input} value={date} min={relais} max={aujourdHui} onChange={e => setDate(e.target.value)} /></label>
      </div>
      {relais && <details><summary style={s.summary}>Journal depuis ma prise de relais ({traces.length})</summary>
        {traces.length ? <ol>{traces.map(entry => <li key={entry.id}><strong>{afficherDate(entry.date)} · {entry.type}</strong><p style={{whiteSpace:"pre-line"}}>{entry.texte}</p></li>)}</ol> : <p>Aucune trace sur cette période.</p>}
      </details>}
      <label style={s.field}>Où en est la personne depuis le dernier point ?<textarea required style={s.textarea} value={situation} onChange={e => setSituation(e.target.value)} placeholder="Objectif de départ, avancées, difficultés qui restent." /></label>
      <label style={s.field}>Son point de vue et ses priorités<textarea style={s.textarea} value={avis} onChange={e => setAvis(e.target.value)} /></label>
      <label style={s.field}>Le parcours actuel lui convient-il ?<select required style={s.input} value={lecture} onChange={e => setLecture(e.target.value)}>
        <option value="">Choisir après échange</option>{["À discuter avec la personne","Poursuite du parcours","Rythme à revoir","Réorientation à proposer"].map(x => <option key={x}>{x}</option>)}
      </select></label>
      <label style={s.field}>Quelle prochaine démarche, et avec qui ?<textarea required style={s.textarea} value={suite} onChange={e => setSuite(e.target.value)} /></label>
      <h3 style={s.h3}>Préparer le prochain rendez-vous individuel en présentiel</h3>
      <div style={s.grid}>
        <label style={s.field}>Dernier présentiel réalisé, si connu hors journal<input style={s.input} type="date" min={relais} max={date} value={dernierSaisi} onChange={e => setDernierSaisi(e.target.value)} /></label>
        <label style={s.field}>Intervalle indicatif en semaines<input style={s.input} type="number" min="1" max="52" value={delai} placeholder={semaines ? String(semaines) : "À convenir"} onChange={e => setDelai(e.target.value)} /></label>
      </div>
      <p style={s.info}>{semaines ? `Hypothèse de planning modifiable : ${semaines} semaines (pas une échéance réglementaire).` : "Choisir un rythme avec la personne."} Les contacts téléphoniques et les absences ne décalent pas ce repère.</p>
      <p aria-live="polite">{cible ? `À proposer autour du ${afficherDate(cible)} · dernier présentiel le ${afficherDate(dernier)}.` : "La date indicative apparaît avec la prise de relais, un présentiel réalisé et un intervalle."}</p>
      {cible && cible < date && <p>Ce repère est déjà passé. Vérifie le journal et conviens d’une nouvelle date si besoin.</p>}
      <label style={s.field}>Date convenue avec la personne, si déjà fixée<input style={s.input} type="date" value={confirmation} min={date} onChange={e => setConfirmation(e.target.value)} /></label>
      <button style={s.mainButton} type="submit">Enregistrer le bilan dans le journal</button>
      {message && <p role="status">{message}</p>}
    </form>
  </section>;
}
