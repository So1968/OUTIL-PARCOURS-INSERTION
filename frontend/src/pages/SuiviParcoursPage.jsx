import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { readStorageJson } from "../lib/storage";
import { construireSuiviParcours, filtrerSuiviParcours } from "../lib/suiviParcours";
import "./suiviParcours.css";

function dateLocale() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
}
const afficherDate = value => value ? value.split("-").reverse().join("/") : "Non renseigné";
const filtresVides = { recherche:"", parcours:"", intensite:"", etat:"", statut:"" };

function lireVue() {
  return construireSuiviParcours(
    readStorageJson("artag-pilotage-actions-rows-v1", []),
    readStorageJson("artag-pilotage-actions-journal-v1", {}),
    readStorageJson("artag-pilotage-actions-suivi-v1", {}),
    dateLocale()
  );
}

export function SuiviParcoursPage() {
  const [vue,setVue] = useState(lireVue);
  const [filtres,setFiltres] = useState(filtresVides);
  const dossiers = vue.dossiers;
  const visibles = useMemo(() => filtrerSuiviParcours(dossiers,filtres), [dossiers,filtres]);
  function update(key,value) {
    setFiltres(current => ({...current,[key]:value}));
  }
  return <main className="page-shell suivi-parcours">
    <header className="page-header page-header-simple">
      <img className="page-logo" src="/logo-artag.png" alt="ARTAG"/>
      <div><h1>Suivi des parcours</h1>
        <p className="page-intro">Vue de lecture de la file active et des bilans enregistrés. Démonstration : données fictives uniquement.</p>
        <Link className="back-link" to="/pilotage-actions">Retour à la file active</Link>
      </div>
    </header>
    <section className="page-card" aria-label="Repères de suivi">
      <div className="suivi-parcours__indicateurs">
        {[
          ["Dossiers identifiés", dossiers.length],
          ["Sans bilan", dossiers.filter(d=>!d.dateBilan).length],
          ["Repères à revoir", dossiers.filter(d=>["Repère à actualiser","Date passée à vérifier","Rythme ou date à convenir"].includes(d.etat)).length],
          ["Dates convenues", dossiers.filter(d=>d.etat==="Date convenue").length],
        ].map(([label,n])=><div key={label}><strong>{n}</strong><span>{label}</span></div>)}
      </div>
      <p>Les dates sont des repères enregistrés, pas des obligations réglementaires. Une date passée ne prouve ni une absence ni un manquement.</p>
      {vue.ignores > 0 && <p role="status">{vue.ignores} ligne(s) sans identifiant stable ou avec doublon ne sont pas rapprochées : vérifier dans la file active.</p>}
    </section>
    <section className="page-card" aria-label="Filtres du suivi">
      <div className="suivi-parcours__filtres">
        <label>Rechercher un dossier<input value={filtres.recherche} onChange={e=>update("recherche",e.target.value)} placeholder="Repère ou numéro"/></label>
        {[
          ["parcours","parcours","Parcours"],["intensite","intensite","Intensité"],["etat","etat","État du repère"],["statut","statutAction","Statut de l’action"]
        ].map(([key,field,label])=><label key={key}>{label}<select value={filtres[key]} onChange={e=>update(key,e.target.value)}>
          <option value="">Tous</option>
          {[...new Set(dossiers.map(d=>d[field]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"fr")).map(v=><option key={v}>{v}</option>)}
        </select></label>)}
      </div>
      <div className="suivi-parcours__commandes">
        <button className="secondary-button" type="button" onClick={()=>setFiltres(filtresVides)}>Effacer les filtres</button>
        <button className="secondary-button" type="button" onClick={()=>setVue(lireVue())}>Actualiser la lecture</button>
      </div>
    </section>
    <section className="page-card" aria-label="Tableau des parcours">
      <h2>{visibles.length} dossier(s) affiché(s) sur {dossiers.length}</h2>
      {!visibles.length ? <p>Aucun dossier correspondant. Utilise la file active pour ajouter des dossiers fictifs ou vérifie les filtres.</p> :
      <div className="suivi-parcours__table" tabIndex={0} role="region" aria-label="Tableau défilant des parcours">
        <table>
          <caption>Les informations manquantes ne sont pas déduites. Ouvrir la fiche pour modifier un suivi.</caption>
          <thead><tr>{["Dossier","Parcours / intensité","Prise de relais","Dernier présentiel depuis relais","Dernier bilan","Repère de présentiel enregistré","Prochaine action","Échéance / statut"].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{visibles.map(d=><tr key={d.id}>
            <th scope="row"><Link to={`/pilotage-actions/dossier/${encodeURIComponent(d.id)}`}>{d.nom}</Link><small>{d.id}</small></th>
            <td>{d.parcours || "Non renseigné"}<small>{d.intensite || "Intensité non renseignée"}</small></td>
            <td>{afficherDate(d.relais)}</td>
            <td>{afficherDate(d.dernierPresentiel)}</td>
            <td>{afficherDate(d.dateBilan)}<small>{d.appreciation}</small></td>
            <td>{d.repereType && <strong>{d.repereType} · {afficherDate(d.repere)}</strong>}<small>{d.etat}</small></td>
            <td className="suivi-parcours__action">{d.action || "À préciser"}<small>{d.sourceAction}</small></td>
            <td>{afficherDate(d.echeanceAction)}<small>{d.statutAction || "Statut non renseigné"}</small></td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>
  </main>;
}
