// Inventaire de recette : une cohorte d'archives n'est PAS une liste de
// dossiers supprimables. Aucune durée légale ni écriture métier ici.
export const CASE_RELATIONS = Object.freeze([
  "caseIdentity", "caseIdentityRevision",
  "caseAutonomy", "caseAutonomyRevision",
  "caseBrief", "caseBriefRevision",
  "caseProfessionalReflection", "caseProfessionalReflectionRevision",
  "caseReferenceRevision", "caseCreationRequest",
  "caseAssignment", "temporaryGrant",
  "sharedNote", "sharedNoteRevision", "privateNote",
  "externalLink", "auditEvent", "workTask", "caseInterview",
]);

export function parseArchiveCutoff(value, now = new Date()) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      !(now instanceof Date) || !Number.isFinite(now.getTime())) {
    throw new Error("CONSERVATION_DATE_INVALIDE");
  }
  const cutoff = new Date(value + "T00:00:00.000Z");
  if (!Number.isFinite(cutoff.getTime()) || cutoff.toISOString().slice(0, 10) !== value || cutoff > now) {
    throw new Error("CONSERVATION_DATE_INVALIDE");
  }
  return cutoff;
}

export function parseInventoryOptions(args, env, now = new Date()) {
  if (env.NODE_ENV === "production" || env.ARTAG_PRIVATE_RECIPE_GATE !== "1" || !env.DATABASE_URL?.trim()) {
    throw new Error("CONSERVATION_RECETTE_REQUISE");
  }
  if (!Array.isArray(args) || args.length !== 1 || !args[0].startsWith("--archives-before=")) {
    throw new Error("CONSERVATION_OPTION_INVALIDE");
  }
  return parseArchiveCutoff(args[0].slice("--archives-before=".length), now);
}

export async function inspectCaseRetention({ db, archivesBefore, now = new Date() } = {}) {
  const cutoff = parseArchiveCutoff(archivesBefore, now);
  if (!db?.$transaction) throw new Error("CONSERVATION_BASE_INDISPONIBLE");
  return db.$transaction(async tx => {
    const active = await tx.caseFile.count({ where: { archivedAt: null } });
    const archived = await tx.caseFile.count({ where: { archivedAt: { not: null } } });
    const archiveCohort = { archivedAt: { lt: cutoff } };
    const cohort = await tx.caseFile.count({ where: archiveCohort });
    const relations = {};
    for (const model of CASE_RELATIONS) {
      // Ne lire que des compteurs. Aucun contenu, identifiant ou motif.
      relations[model] = await tx[model].count({ where: { caseFile: { is: archiveCohort } } });
    }
    return {
      dryRun: true,
      deletionAuthorized: false,
      dateBasis: "ARCHIVED_AT_NOT_LAST_CONTACT",
      archivesBefore: cutoff.toISOString().slice(0, 10),
      cases: { active, archived, archiveCohort: cohort },
      relatedRowsInArchiveCohort: relations,
    };
  }, { isolationLevel: "RepeatableRead" });
}
