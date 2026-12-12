import { Link } from "react-router-dom";
import { ACCOMPAGNEMENT_ROLES, CONTINUITE_ROLES, PARCOURS_ROLES, PORTE_DIRECTION_ROLES, roleIsAllowed } from "../auth/access";
import { useRole } from "../auth/useRole";

export function AccueilPage() {
  const { currentRole } = useRole();
  const parcours = roleIsAllowed(currentRole, PARCOURS_ROLES);
  const appui = roleIsAllowed(currentRole, ACCOMPAGNEMENT_ROLES);

  return (
    <main className="accueil-simple">
      <div className="accueil-simple__wrap">
        <header className="accueil-simple__header">
          <img className="accueil-simple__logo" src="/logo-artag.png" alt="ARTAG" />
          <div>
            <p className="accueil-simple__label">Outil de parcours et d’appui insertion</p>
            <h1>Qu’est-ce que je fais maintenant ?</h1>
          </div>
        </header>

        {(parcours || appui) && (
          <nav className="accueil-simple__grid" aria-label="Actions principales">
            {parcours && (
              <Link className="accueil-simple__card" aria-label="Parcours social socio-professionnel" to="/parcours-social-socio-professionnel">
                <span>Parcours social<br />socio-professionnel</span>
              </Link>
            )}
            {appui && (
              <Link className="accueil-simple__card" to="/accompagnement-global">Appui TNS</Link>
            )}
          </nav>
        )}

        <svg className="accueil-simple__chemin" viewBox="0 0 960 54" aria-hidden="true">
          <path d="M5 38 C180 49 252 1 415 26 S686 49 774 23 Q858 1 955 18" />
          <circle cx="415" cy="26" r="4" />
        </svg>

        <nav className="accueil-simple__raccourcis" aria-label="Autres espaces autorisés">
          {appui && (
            <>
              <Link to="/evaluation-personne">Ouvrir l’évaluation</Link>
              <Link to="/pilotage-actions">Ouvrir la file active</Link>
            </>
          )}
          {roleIsAllowed(currentRole, CONTINUITE_ROLES) && (
            <Link to="/continuite-service">Continuité de service</Link>
          )}
          {roleIsAllowed(currentRole, PORTE_DIRECTION_ROLES) && (
            <Link className="accueil-simple__direction" to="/direction">
              <svg width="20" height="24" viewBox="0 0 20 24" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M2 22V10a8 8 0 0 1 16 0v12ZM5 22V10a5 5 0 0 1 10 0v12M8 6v16m4-16v16" />
                <circle cx="13" cy="15" r="1" fill="currentColor" />
              </svg>
              Direction
            </Link>
          )}
        </nav>

        <p className="accueil-simple__signature">Outil conçu par Sofia de los Rios dans le cadre de sa mission.</p>
      </div>
    </main>
  );
}
