import { createHash } from "node:crypto";
import { readFile, lstat } from "node:fs/promises";
import { createContentEncryption, ContentEncryptionError } from "../src/contentEncryption.js";
import { PrismaClient } from "@prisma/client";

// JAMAIS de sauvegarde de production : uniquement la base éphémère GitHub CI.
// Ce programme ne lit ni comptes ni secrets institutionnels ; il vérifie une
// empreinte de quelques objets strictement fictifs.
export function ensureEphemeralRecoveryTarget(env = process.env) {
  if (env.ARTAG_DB_INTEGRATION_TEST !== "1" ||
      env.ARTAG_RECOVERY_REHEARSAL !== "1" ||
      env.NODE_ENV === "production") {
    throw new Error("RECETTE_EPHEMERE_REQUISE");
  }
  let url;
  try { url = new URL(env.DATABASE_URL); }
  catch { throw new Error("CIBLE_RECETTE_INVALIDE"); }
  if (!["postgresql:", "postgres:"].includes(url.protocol) ||
      !["127.0.0.1", "localhost"].includes(url.hostname) ||
      url.port !== "5432" ||
      !["/artag_ci_demo", "/artag_ci_restore"].includes(url.pathname) ||
      url.searchParams.get("schema") !== "public" ||
      [...url.searchParams.keys()].length !== 1 || url.hash) {
    throw new Error("CIBLE_RECETTE_INVALIDE");
  }
  return url.pathname.slice(1);
}

const userId = "00000000-0000-4000-8000-000000000047";
const taskIds = [
  "00000000-0000-4000-8000-000000000048",
  "00000000-0000-4000-8000-000000000049",
];
const eventRequestId = "00000000-0000-4000-8000-000000000050";
const caseId = "00000000-0000-4000-8000-000000000051";
const referenceActorId = "00000000-0000-4000-8000-000000000052";
const creationRequestId = "00000000-0000-4000-8000-000000000053";
const recoveryIdentity = { lastName: "FICTIF RESTAURATION", firstName: "Recette", insertisNumber: "INSERTIS-RECETTE-FICTIVE", age: 40 };

const encryptedNoteId = "00000000-0000-4000-8000-000000000054";
const encryptedTexts = ["Écrit de recette fictif — version initiale.", "Écrit de recette fictif — version corrigée."];
const contextFor = revision => ({ caseId, recordId: encryptedNoteId, field: "recovery.sharedNote.text", revision });

async function readRecoveryKeys(env) {
  const path = env.ARTAG_RECOVERY_KEYS_FILE;
  if (!path) throw new Error("CLES_RECETTE_REQUISES");
  const metadata = await lstat(path);
  if (!metadata.isFile() || metadata.size > 1024 || (metadata.mode & 0o077) !== 0) {
    throw new Error("FICHIER_CLES_RECETTE_INVALIDE");
  }
  const input = JSON.parse(await readFile(path, "utf8"));
  if (!input || Object.keys(input).length !== 2 ||
      !["old","current"].every(key => typeof input[key] === "string" && /^[A-Za-z0-9_-]{43}$/.test(input[key]))) {
    throw new Error("CLES_RECETTE_INVALIDES");
  }
  const keys = new Map(Object.entries(input).map(([id,value]) => {
    const key = Buffer.from(value,"base64url");
    if (key.length !== 32 || key.toString("base64url") !== value) throw new Error("CLES_RECETTE_INVALIDES");
    return [id,key];
  }));
  if (keys.get("old").equals(keys.get("current"))) throw new Error("CLES_RECETTE_IDENTIQUES");
  return keys;
}

async function seed(db, env, keys) {
  if (ensureEphemeralRecoveryTarget(env) !== "artag_ci_demo") {
    throw new Error("SEMIS_AUTORISE_SUR_BASE_ORIGINE_UNIQUEMENT");
  }
  // Le schéma est déployé par les migrations dans GitHub Actions, jamais ici.
  await db.userAccount.create({
    data: {
      id: userId, email: "recovery-fixture" + String.fromCharCode(64) + "example.org",
      role: "APPUI_TNS", enabled: true,
    },
  });
  await db.workTask.createMany({ data: [
    {
      id: taskIds[0], ownerId: userId, title: "Action de recette fictive",
      dueDate: new Date("2026-10-28T00:00:00Z"),
      reminderDaysBefore: 2, estimatedMinutes: 20, status: "A_FAIRE",
    },
    {
      id: taskIds[1], ownerId: userId, title: "Action terminée fictive",
      dueDate: new Date("2026-10-22T00:00:00Z"),
      reminderDaysBefore: 1, estimatedMinutes: 15, status: "FAIT",
    },
  ] });
  await db.workEvent.create({
    data: {
      ownerId: userId, requestId: eventRequestId,
      day: new Date("2026-10-23T00:00:00Z"),
      kind: "APPEL", state: "EFFECTUE", minutes: 10,
    },
  });
  await db.userAccount.create({ data: {
    id: referenceActorId, email: "reference-recovery-fictive" + String.fromCharCode(64) + "example.org",
    role: "REFERENTE", enabled: true,
  } });
  await db.caseFile.create({ data: {
    id: caseId, referentId: referenceActorId, artagReference: "ARTAG-RECETTE-FICTIVE", version: 2,
  } });
  await db.caseReferenceRevision.create({ data: {
    caseId, dossierVersion: 1, previousReference: null, artagReference: "ARTAG-RECETTE-FICTIVE",
    actorId: referenceActorId, reason: "Création du dossier",
  } });
  await db.caseCreationRequest.create({ data: {
    actorId: referenceActorId, requestId: creationRequestId, caseId,
    referenceDigest: createHash("sha256").update("ARTAG-RECETTE-FICTIVE").digest("hex"),
  } });
  await db.auditEvent.create({ data: {
    caseId, actorId: referenceActorId, eventType: "CASE_CREATED",
    purpose: "Création d'un dossier identifié par sa référente titulaire",
  } });
  await db.caseIdentity.create({ data: { caseId, dossierVersion: 2, ...recoveryIdentity } });
  await db.caseIdentityRevision.create({ data: { caseId, dossierVersion: 2, previousLastName: null,
    previousFirstName: null, previousInsertisNumber: null, previousAge: null, ...recoveryIdentity,
    actorId: referenceActorId, reason: "Saisie d’identité strictement fictive" } });
  await db.auditEvent.create({ data: { caseId, actorId: referenceActorId, eventType: "CASE_IDENTITY_UPDATED",
    purpose: "Modification versionnée du bloc identité du dossier" } });
  await db.auditEvent.create({
    data: { actorId: userId, eventType: "RECOVERY_FIXTURE", purpose: "Recette fictive de restauration" },
  });

  // Enveloppes de test dans des champs texte existants : ce n'est pas
  // une migration ni un format métier activé. Aucun service HTTP n'est lancé.
  const first = createContentEncryption({activeKeyId:"old",keys});
  const current = createContentEncryption({activeKeyId:"current",keys});
  const oldText = JSON.stringify(first.encrypt(encryptedTexts[0], contextFor(1)));
  const newText = JSON.stringify(current.encrypt(encryptedTexts[1], contextFor(2)));
  await db.sharedNote.create({data:{
    id: encryptedNoteId, caseId, text:newText, version:2, validated:false,
  }});
  await db.sharedNoteRevision.createMany({data:[
    {noteId:encryptedNoteId,caseId,version:1,text:oldText,actorId:referenceActorId,reason:"Recette chiffrée initiale"},
    {noteId:encryptedNoteId,caseId,version:2,text:newText,actorId:referenceActorId,reason:"Recette chiffrée corrigée"},
  ]});
  await db.caseFile.update({where:{id:caseId},data:{version:4}});
}

async function encryptedSnapshot(db,keys) {
  const note = await db.sharedNote.findUnique({where:{id:encryptedNoteId},select:{
    id:true,caseId:true,text:true,version:true,validated:true,createdAt:true,updatedAt:true,
  }});
  const revisions = await db.sharedNoteRevision.findMany({
    where:{noteId:encryptedNoteId},orderBy:{version:"asc"},
    select:{caseId:true,noteId:true,version:true,text:true,actorId:true,reason:true,validated:true,createdAt:true},
  });
  if (!note || note.caseId !== caseId || note.version !== 2 || note.validated ||
      revisions.length !== 2 || revisions[0].version !== 1 || revisions[1].version !== 2 ||
      revisions[1].text !== note.text ||
      revisions.some(row=>row.caseId!==caseId || row.noteId!==encryptedNoteId ||
        row.actorId!==referenceActorId || row.validated)) throw new Error("HISTORIQUE_RECETTE_INVALIDE");
  const cipher = createContentEncryption({activeKeyId:"current",keys});
  const currentOnly = createContentEncryption({activeKeyId:"current",keys:new Map([["current",keys.get("current")]])});
  const old = JSON.parse(revisions[0].text);
  const latest = JSON.parse(revisions[1].text);
  if (old.keyId !== "old" || latest.keyId !== "current" ||
      cipher.decrypt(old,contextFor(1)) !== encryptedTexts[0] ||
      cipher.decrypt(latest,contextFor(2)) !== encryptedTexts[1] ||
      currentOnly.decrypt(latest,contextFor(2)) !== encryptedTexts[1]) {
    throw new Error("CONTENU_RECETTE_INVALIDE");
  }
  let rejected = false;
  try { currentOnly.decrypt(old,contextFor(1)); }
  catch(error) { if (!(error instanceof ContentEncryptionError)) throw error; rejected = true; }
  if (!rejected) throw new Error("ANCIENNE_CLE_RECETTE_REQUISE");
  // L'empreinte porte sur les enveloppes et métadonnées, jamais les clés.
  return {note,revisions};
}

async function snapshot(db, keys) {
  const [user, tasks, events, auditCount, caseFile, referenceRevisions, referenceActor, creationRequest, creationAuditCount,
    caseIdentity, identityRevisions, identityAuditCount] = await Promise.all([
    db.userAccount.findUnique({
      where: { id: userId }, select: { id: true, role: true, enabled: true },
    }),
    db.workTask.findMany({
      where: { ownerId: userId },
      select: {
        id: true, title: true, dueDate: true, estimatedMinutes: true,
        reminderDaysBefore: true, status: true,
      },
      orderBy: { id: "asc" },
    }),
    db.workEvent.findMany({
      where: { ownerId: userId },
      select: { requestId: true, day: true, kind: true, state: true, minutes: true },
      orderBy: { requestId: "asc" },
    }),
    db.auditEvent.count({
      where: { actorId: userId, eventType: "RECOVERY_FIXTURE" },
    }),
    db.caseFile.findUnique({ where: { id: caseId }, select: { id: true, artagReference: true, version: true, referentId: true } }),
    db.caseReferenceRevision.findMany({ where: { caseId }, orderBy: { dossierVersion: "asc" },
      select: { dossierVersion: true, previousReference: true, artagReference: true, actorId: true, reason: true, createdAt: true } }),
    db.userAccount.findUnique({ where: { id: referenceActorId }, select: { id: true, role: true, enabled: true } }),
    db.caseCreationRequest.findUnique({ where: { caseId }, select: {
      actorId: true, requestId: true, caseId: true, referenceDigest: true, createdAt: true,
    } }),
    db.auditEvent.count({ where: { caseId, actorId: referenceActorId, eventType: "CASE_CREATED" } }),
    db.caseIdentity.findUnique({ where: { caseId }, select: { caseId: true, dossierVersion: true,
      lastName: true, firstName: true, insertisNumber: true, age: true } }),
    db.caseIdentityRevision.findMany({ where: { caseId }, orderBy: { dossierVersion: "asc" }, select: {
      dossierVersion: true, previousLastName: true, previousFirstName: true, previousInsertisNumber: true, previousAge: true,
      lastName: true, firstName: true, insertisNumber: true, age: true, actorId: true, reason: true, createdAt: true,
    } }),
    db.auditEvent.count({ where: { caseId, actorId: referenceActorId, eventType: "CASE_IDENTITY_UPDATED" } }),
  ]);
  if (!user?.enabled || user.role !== "APPUI_TNS" ||
      tasks.length !== 2 || events.length !== 1 || auditCount !== 1 ||
      tasks[0].id !== taskIds[0] || tasks[1].id !== taskIds[1] ||
      events[0].requestId !== eventRequestId || caseFile?.artagReference !== "ARTAG-RECETTE-FICTIVE" ||
      caseFile.version !== 4 || caseFile.referentId !== referenceActorId ||
      !referenceActor?.enabled || referenceActor.role !== "REFERENTE" ||
      referenceRevisions.length !== 1 || referenceRevisions[0].dossierVersion !== 1 ||
      referenceRevisions[0].previousReference !== null || referenceRevisions[0].artagReference !== caseFile.artagReference ||
      referenceRevisions[0].actorId !== referenceActorId || referenceRevisions[0].reason !== "Création du dossier" || creationAuditCount !== 1 ||
      creationRequest?.requestId !== creationRequestId || creationRequest.actorId !== referenceActorId ||
      creationRequest.caseId !== caseId || creationRequest.referenceDigest !== createHash("sha256").update("ARTAG-RECETTE-FICTIVE").digest("hex")) {
    throw new Error("DONNEES_FICTIVES_ABSENTES_OU_CORROMPUES");
  }
  if (caseIdentity?.dossierVersion !== 2 || identityRevisions.length !== 1 || identityRevisions[0].dossierVersion !== 2
    || Object.entries(recoveryIdentity).some(([field, value]) => caseIdentity[field] !== value || identityRevisions[0][field] !== value)
    || ["previousLastName", "previousFirstName", "previousInsertisNumber", "previousAge"].some(field => identityRevisions[0][field] !== null)
    || identityRevisions[0].actorId !== referenceActorId || identityRevisions[0].reason !== "Saisie d’identité strictement fictive" || identityAuditCount !== 1) {
    throw new Error("IDENTITE_FICTIVE_ABSENTE_OU_CORROMPUE");
  }
  return { user, tasks, events, auditCount, caseFile, referenceRevisions, referenceActor, creationRequest, creationAuditCount,
    caseIdentity, identityRevisions, identityAuditCount, encrypted: await encryptedSnapshot(db,keys) };
}

export function fingerprint(data) {
  return createHash("sha256").update(JSON.stringify(data)).digest("hex");
}

async function main() {
  const target = ensureEphemeralRecoveryTarget(process.env);
  const action = process.argv[2];
  if (!["seed", "checksum"].includes(action) || process.argv.length !== 3) {
    throw new Error("ACTION_RECETTE_INVALIDE");
  }
  if (action === "seed" && target !== "artag_ci_demo") {
    throw new Error("SEMIS_AUTORISE_SUR_BASE_ORIGINE_UNIQUEMENT");
  }
  const keys = await readRecoveryKeys(process.env);
  const db = new PrismaClient();
  try {
    await db.$connect();
    if (action === "seed") await seed(db, process.env, keys);
    const result = fingerprint(await snapshot(db, keys));
    // Seulement une empreinte de données fictives. Jamais d'URL SQL ou de contenu.
    process.stdout.write(result + "\n");
  } finally {
    await db.$disconnect();
  }
}
main().catch(() => {
  // Ne pas afficher l'URL SQL ni les valeurs Prisma en cas d'erreur.
  process.stderr.write("Échec de la recette de récupération fictive.\n");
  process.exitCode = 1;
});
