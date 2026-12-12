import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import {
  ACCOMPAGNEMENT_ROLES,
  CONTINUITE_ROLES,
  DIRECTION_ROLES,
  GOUVERNANCE_ROLES,
  PARCOURS_ROLES,
  PORTE_DIRECTION_ROLES,
} from "./auth/access";
import { PrototypeProfileBanner } from "./auth/PrototypeProfileBanner";
import { RequireRole } from "./auth/RequireRole";
import { RoleProvider } from "./auth/RoleContext";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { AppNavigation } from "./components/AppNavigation";
import { AccessDeniedPage } from "./pages/AccessDeniedPage";
import { AccueilPage } from "./pages/AccueilPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { secureTaskApiEnabled } from "./lib/secureTasksApi";
import { secureNotesApiEnabled, secureNotesModeRequested } from "./lib/secureNotesMode";

function lazyNamed(importer, exportName) {
  return lazy(() => importer().then((module) => ({ default: module[exportName] })));
}

const CadreOrientationPage = lazyNamed(() => import("./pages/CadreOrientationPage"), "CadreOrientationPage");
const ContinuiteServicePage = lazyNamed(() => import("./pages/ContinuiteServicePage"), "ContinuiteServicePage");
const DirectionPage = lazyNamed(() => import("./pages/DirectionPage"), "DirectionPage");
const DirectionRegulationPage = lazyNamed(() => import("./pages/DirectionRegulationPage"), "DirectionRegulationPage");
const DocumentsHubPage = lazyNamed(() => import("./pages/DocumentsHubPage"), "DocumentsHubPage");
const DossierAvecRdvPage = lazyNamed(() => import("./pages/DossierAvecRdvPage"), "DossierAvecRdvPage");
const DossierPage = lazyNamed(() => import("./pages/DossierPage"), "DossierPage");
const DossierPersonnePage = lazyNamed(() => import("./pages/DossierPersonnePage"), "DossierPersonnePage");
const EcheancesVigilancesPage = lazyNamed(() => import("./pages/EcheancesVigilancesPage"), "EcheancesVigilancesPage");
const EvaluationPersonnePage = lazyNamed(() => import("./pages/EvaluationPersonnePage"), "EvaluationPersonnePage");
const GouvernancePage = lazyNamed(() => import("./pages/GouvernancePage"), "GouvernancePage");
const LectureGlobaleOptimiseePage = lazyNamed(
  () => import("./pages/LectureGlobaleOptimiseePage"),
  "LectureGlobaleOptimiseePage",
);
const ModuleDomainePage = lazyNamed(() => import("./pages/ModuleDomainePage"), "ModuleDomainePage");
const ParcoursPage = lazyNamed(() => import("./pages/ParcoursPage"), "ParcoursPage");
const SuiviParcoursPage = lazyNamed(() => import("./pages/SuiviParcoursPage"), "SuiviParcoursPage");
const PilotageActionsPage = lazyNamed(() => import("./pages/PilotageActionsPage"), "PilotageActionsPage");
const BureauTravailRoute = lazyNamed(() => import("./pages/BureauTravailRoute"), "BureauTravailRoute");
const RendezVousSuiviPage = lazyNamed(() => import("./pages/RendezVousSuiviPage"), "RendezVousSuiviPage");
const SasInsertisPage = lazyNamed(() => import("./pages/SasInsertisPage"), "SasInsertisPage");
const SocleAutonomiePage = lazyNamed(() => import("./pages/SocleAutonomiePage"), "SocleAutonomiePage");
const TnsCoordinationPage = lazyNamed(() => import("./pages/TnsCoordinationPage"), "TnsCoordinationPage");
const TnsFicheMinutePage = lazyNamed(() => import("./pages/TnsFicheMinutePage"), "TnsFicheMinutePage");
const TnsPage = lazyNamed(() => import("./pages/TnsPage"), "TnsPage");
const SecureSharedNotesPage = lazyNamed(() => import("./pages/SecureSharedNotesPage"), "SecureSharedNotesPage");
const SecureCaseDirectoryPage = lazyNamed(() => import("./pages/SecureCaseDirectoryPage"), "SecureCaseDirectoryPage");
const SecureCaseReferencePage = lazyNamed(() => import("./pages/SecureCaseReferencePage"), "SecureCaseReferencePage");
const SecureCaseIdentityPage = lazyNamed(() => import("./pages/SecureCaseIdentityPage"), "SecureCaseIdentityPage");
const SecureCaseAutonomyPage = lazyNamed(() => import("./pages/SecureCaseAutonomyPage"), "SecureCaseAutonomyPage");
const SecureCaseBriefPage = lazyNamed(() => import("./pages/SecureCaseBriefPage"), "SecureCaseBriefPage");
const SecureProfessionalReflectionPage = lazyNamed(() => import("./pages/SecureProfessionalReflectionPage"), "SecureProfessionalReflectionPage");
const SecureCaseFollowUpPage = lazyNamed(() => import("./pages/SecureCaseFollowUpPage"), "SecureCaseFollowUpPage");

function ProtectedPage({ allowedRoles, children }) {
  return <RequireRole allowedRoles={allowedRoles}>{children}</RequireRole>;
}

function AppRoutes() {
  return (
    <Suspense fallback={<div className="route-loading" role="status">Ouverture de l’espace…</div>}>
      <Routes>
        <Route path="/" element={<AccueilPage />} />
        <Route path="/acces-refuse" element={<AccessDeniedPage />} />

        <Route path="/evaluation-personne" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><EvaluationPersonnePage /></ProtectedPage>} />
        <Route path="/evaluation-personne/:dossierId" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><EvaluationPersonnePage /></ProtectedPage>} />
        <Route path="/pilotage-actions/suivi-parcours" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><SuiviParcoursPage /></ProtectedPage>} />
        <Route path="/pilotage-actions" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><PilotageActionsPage /></ProtectedPage>} />
        <Route path="/bureau-quotidien" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><BureauTravailRoute /></ProtectedPage>} />
        <Route path="/pilotage-actions/dossier/:dossierId" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><DossierPersonnePage /></ProtectedPage>} />
        <Route path="/sas-insertis" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><SasInsertisPage /></ProtectedPage>} />

        <Route path="/parcours-social-socio-professionnel" element={<ProtectedPage allowedRoles={PARCOURS_ROLES}><ParcoursPage /></ProtectedPage>} />
        <Route path="/parcours-social-socio-professionnel/dossier" element={<ProtectedPage allowedRoles={PARCOURS_ROLES}><DossierAvecRdvPage /></ProtectedPage>} />
        <Route path="/parcours-social-socio-professionnel/dossier/rendez-vous" element={<ProtectedPage allowedRoles={CONTINUITE_ROLES}><RendezVousSuiviPage /></ProtectedPage>} />
        <Route path="/parcours-social-socio-professionnel/dossier/modules/:moduleId" element={<ProtectedPage allowedRoles={PARCOURS_ROLES}><ModuleDomainePage /></ProtectedPage>} />
        <Route path="/parcours-social-socio-professionnel/dossier/continuite" element={<ProtectedPage allowedRoles={CONTINUITE_ROLES}><DossierPage mode="continuite" /></ProtectedPage>} />
        <Route path="/parcours-social-socio-professionnel/socle" element={<ProtectedPage allowedRoles={PARCOURS_ROLES}><SocleAutonomiePage /></ProtectedPage>} />
        <Route path="/continuite-service" element={<ProtectedPage allowedRoles={CONTINUITE_ROLES}><ContinuiteServicePage /></ProtectedPage>} />

        <Route path="/accompagnement-global" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><TnsPage /></ProtectedPage>} />
        <Route path="/accompagnement-global/fiche-minute" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><TnsFicheMinutePage /></ProtectedPage>} />
        <Route path="/accompagnement-global/lecture-globale" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><LectureGlobaleOptimiseePage /></ProtectedPage>} />
        <Route path="/accompagnement-global/echeances-vigilances" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><EcheancesVigilancesPage /></ProtectedPage>} />
        <Route path="/accompagnement-global/documents" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><DocumentsHubPage /></ProtectedPage>} />
        <Route path="/accompagnement-global/orientation" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><CadreOrientationPage /></ProtectedPage>} />
        <Route path="/accompagnement-global/coordination" element={<ProtectedPage allowedRoles={ACCOMPAGNEMENT_ROLES}><TnsCoordinationPage /></ProtectedPage>} />

        <Route path="/direction" element={<ProtectedPage allowedRoles={PORTE_DIRECTION_ROLES}><DirectionPage /></ProtectedPage>} />
        <Route path="/direction/regulation" element={<ProtectedPage allowedRoles={DIRECTION_ROLES}><DirectionRegulationPage /></ProtectedPage>} />
        <Route path="/direction/gouvernance" element={<ProtectedPage allowedRoles={GOUVERNANCE_ROLES}><GouvernancePage /></ProtectedPage>} />

        <Route path="/appui-tns/coordination" element={<Navigate to="/accompagnement-global/coordination" replace />} />
        <Route path="/appui-tns" element={<Navigate to="/accompagnement-global" replace />} />
        <Route path="/appui-tns/fiche-minute" element={<Navigate to="/accompagnement-global/fiche-minute" replace />} />
        <Route path="/appui-tns/analyse" element={<Navigate to="/accompagnement-global/lecture-globale" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

function SecureWorkApp() {
  // Les anciens écrans stockent encore des données métier dans localStorage.
  // Ils restent hors du mode serveur HTTPS tant que leur migration n'est pas
  // achevée : pas de sélection de rôle fictif ni de fuite par route directe.
  return (
    <AppErrorBoundary>
      <Suspense fallback={<div role="status">Ouverture du bureau professionnel…</div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/bureau-quotidien" replace />} />
          <Route path="/bureau-quotidien" element={<BureauTravailRoute />} />
          {secureNotesApiEnabled() && <Route path="/dossiers" element={<SecureCaseDirectoryPage />} />}
          {secureNotesApiEnabled() && <Route path="/dossiers/:caseId/reference-artag" element={<SecureCaseReferencePage />} />}
          {secureNotesApiEnabled() && <Route path="/dossiers/:caseId/identite" element={<SecureCaseIdentityPage />} />}
          {secureNotesApiEnabled() && <Route path="/dossiers/:caseId/socle-autonomie" element={<SecureCaseAutonomyPage />} />}
          {secureNotesApiEnabled() && <Route path="/dossiers/:caseId/synthese-courte" element={<SecureCaseBriefPage type="synthese-courte" />} />}
          {secureNotesApiEnabled() && <Route path="/dossiers/:caseId/note-continuite" element={<SecureCaseBriefPage type="note-continuite" />} />}
          {secureNotesApiEnabled() && <Route path="/dossiers/:caseId/relation-aide" element={<SecureProfessionalReflectionPage />} />}
          {secureNotesApiEnabled() && secureTaskApiEnabled() && <Route path="/dossiers/:caseId/actions-suivi" element={<SecureCaseFollowUpPage />} />}
          {secureNotesApiEnabled() && <Route path="/dossiers/:caseId/notes-partagees" element={<SecureSharedNotesPage />} />}
          <Route path="*" element={
            <main className="page-shell">
              <h1>Module non activé en mode professionnel sécurisé</h1>
              <p>Les anciens écrans de démonstration restent fermés jusqu’à leur migration vers l’API sécurisée.</p>
              <p><a href="/bureau-quotidien">Ouvrir le bureau professionnel</a></p>
            </main>
          } />
        </Routes>
      </Suspense>
    </AppErrorBoundary>
  );
}

export default function App() {
  if (secureNotesModeRequested() && !secureNotesApiEnabled()) {
    return <main className="page-shell"><h1>Connexion HTTPS requise</h1>
      <p>Ouvrez l’adresse sécurisée de l’application pour accéder à l’espace professionnel.</p></main>;
  }
  if (secureTaskApiEnabled() || secureNotesApiEnabled()) return <SecureWorkApp />;
  return (
    <RoleProvider>
      <PrototypeProfileBanner />
      <AppNavigation />
      <AppErrorBoundary>
        <AppRoutes />
      </AppErrorBoundary>
    </RoleProvider>
  );
}
