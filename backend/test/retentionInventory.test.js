import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { CASE_RELATIONS, parseArchiveCutoff, parseInventoryOptions, inspectCaseRetention } from "../src/retentionInventory.js";

const now = new Date("2026-12-06T12:00:00Z");
const before = "2026-01-01";
const env = { ARTAG_PRIVATE_RECIPE_GATE: "1", DATABASE_URL: "fictif" };

test("date explicite, stricte, sans durée par défaut ni mode de suppression", () => {
  assert.equal(parseArchiveCutoff(before, now).toISOString(), "2026-01-01T00:00:00.000Z");
  for (const value of ["", "2026-02-30", "2027-01-01", "01/01/2026", undefined]) {
    assert.throws(() => parseArchiveCutoff(value, now));
  }
  assert.throws(() => parseInventoryOptions([], env, now));
  assert.throws(() => parseInventoryOptions(["--apply"], env, now));
  assert.throws(() => parseInventoryOptions(["--archives-before=" + before, "--apply"], env, now));
  assert.throws(() => parseInventoryOptions(["--archives-before=" + before], { ...env, NODE_ENV: "production" }, now));
  assert.throws(() => parseInventoryOptions(["--archives-before=" + before], { ...env, ARTAG_PRIVATE_RECIPE_GATE: "0" }, now));
  assert.equal(parseInventoryOptions(["--archives-before=" + before], env, now).toISOString(), "2026-01-01T00:00:00.000Z");
});

test("l'inventaire ne requiert que count, ne retourne aucun dossier et n'autorise aucune suppression", async () => {
  const calls = [];
  const tx = Object.fromEntries(["caseFile", ...CASE_RELATIONS].map(model => [model, {
    count: async args => { calls.push({ model, args }); return 1; },
  }]));
  const db = { $transaction: async (fn, options) => {
    assert.equal(options.isolationLevel, "RepeatableRead");
    return fn(tx);
  }};
  const result = await inspectCaseRetention({ db, archivesBefore: before, now });
  assert.equal(result.dryRun, true);
  assert.equal(result.deletionAuthorized, false);
  assert.equal(result.dateBasis, "ARCHIVED_AT_NOT_LAST_CONTACT");
  assert.deepEqual(result.cases, { active:1, archived:1, archiveCohort:1 });
  assert.deepEqual(Object.keys(result.relatedRowsInArchiveCohort), CASE_RELATIONS);
  assert.equal(calls.length, 3 + CASE_RELATIONS.length);
  for (const call of calls.slice(3)) {
    assert.deepEqual(call.args.where.caseFile.is.archivedAt, { lt: new Date("2026-01-01T00:00:00.000Z") });
  }
});

test("PostgreSQL fictif : filtre strict d'archivage, inventaire de l'identité et conservation des lignes", {
  skip: process.env.ARTAG_DB_INTEGRATION_TEST !== "1",
}, async () => {
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient();
  const ids = [randomUUID(),randomUUID(),randomUUID()];
  try {
    const initial = await inspectCaseRetention({ db, archivesBefore:before, now });
    await db.caseFile.createMany({ data:[
      { id:ids[0], archivedAt:new Date("2025-12-31T23:59:59Z") },
      { id:ids[1], archivedAt:new Date("2026-01-01T00:00:00Z") },
      { id:ids[2] },
    ] });
    await db.caseIdentity.createMany({ data:ids.map(caseId=>({caseId,dossierVersion:0,lastName:"FICTIF"})) });
    const result = await inspectCaseRetention({ db, archivesBefore:before, now });
    assert.equal(result.cases.active, initial.cases.active + 1);
    assert.equal(result.cases.archived, initial.cases.archived + 2);
    assert.equal(result.cases.archiveCohort, initial.cases.archiveCohort + 1);
    assert.equal(result.relatedRowsInArchiveCohort.caseIdentity, initial.relatedRowsInArchiveCohort.caseIdentity + 1);
    assert.equal(await db.caseIdentity.count({ where:{caseId:{in:ids}} }), 3);
    const serialized = JSON.stringify(result);
    for (const id of ids) assert.ok(!serialized.includes(id));
    assert.ok(!serialized.includes("FICTIF"));
  } finally {
    await db.caseIdentity.deleteMany({where:{caseId:{in:ids}}});
    await db.caseFile.deleteMany({where:{id:{in:ids}}});
    await db.$disconnect();
  }
});
