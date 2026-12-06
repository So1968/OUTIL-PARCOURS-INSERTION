import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app.js";
import { issueSession, COOKIE_NAME, revokeSession } from "../src/sessions.js";

test("PostgreSQL HTTP : aucune lecture sans session, droits serveur et journal", {
  skip: process.env.ARTAG_DB_INTEGRATION_TEST !== "1",
}, async () => {
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient();
  const userId = randomUUID(), otherId = randomUUID(), caseId = randomUUID();
  let server;
  try {
    await db.$connect();
    await db.userAccount.createMany({
      data: [
        { id: userId, email: `session-${userId}@example.org`, role: "REFERENTE", enabled: true },
        { id: otherId, email: `session-${otherId}@example.org`, role: "DIRECTION", enabled: true },
      ],
    });
    await db.caseFile.create({ data: { id: caseId, referentId: userId } });
    await db.privateNote.create({
      data: { caseId, authorId: userId, text: "NOTE_FICTIVE_NON_TRANSFEREE" },
    });
    const { token } = await issueSession({ db, userId });
    const { token: otherToken } = await issueSession({ db, userId: otherId });
    server = createApp({ privateDb: db }).listen(0, "127.0.0.1");
    await once(server, "listening");
    const url = `http://127.0.0.1:${server.address().port}/api/dossiers/${caseId}/overview`;
    const unauthorized = await fetch(url, { headers: { "X-Role": "REFERENTE" } });
    assert.equal(unauthorized.status, 404);
    const other = await fetch(url, { headers: { Cookie: `${COOKIE_NAME}=${otherToken}` } });
    assert.equal(other.status, 404);
    const allowed = await fetch(url, { headers: { Cookie: `${COOKIE_NAME}=${token}` } });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.headers.get("cache-control"), "no-store");
    const payload = await allowed.json();
    assert.deepEqual(Object.keys(payload).sort(), ["id", "updatedAt", "version"]);
    assert.equal(JSON.stringify(payload).includes("NOTE_FICTIVE"), false);
    assert.equal(payload.id, caseId);
    const audit = await db.auditEvent.findMany({ where: { caseId } });
    assert.equal(audit.length, 1);
    assert.equal(audit[0].actorId, userId);
    await revokeSession({ db, cookieHeader: `${COOKIE_NAME}=${token}` });
    const afterRevocation = await fetch(url, { headers: { Cookie: `${COOKIE_NAME}=${token}` } });
    assert.equal(afterRevocation.status, 404);
    assert.equal((await db.auditEvent.count({ where: { caseId } })), 1);
    const forbiddenWrite = await fetch(url, { method: "POST" });
    assert.equal(forbiddenWrite.status, 503);
  } finally {
    if (server) await new Promise((resolve, reject) =>
      server.close(error => error ? reject(error) : resolve()));
    await db.auditEvent.deleteMany({ where: { caseId } });
    await db.webSession.deleteMany({ where: { userId: { in: [userId, otherId] } } });
    await db.privateNote.deleteMany({ where: { caseId } });
    await db.caseFile.deleteMany({ where: { id: caseId } });
    await db.userAccount.deleteMany({ where: { id: { in: [userId, otherId] } } });
    await db.$disconnect();
  }
});

test("PostgreSQL HTTP : retrait d'affectation et de dérogation, expiration et archivage sans renouveler les sessions", {
  skip: process.env.ARTAG_DB_INTEGRATION_TEST !== "1",
}, async () => {
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient();
  const ids = Array.from({length: 5}, () => randomUUID());
  const [ref, colleague, direction, technical, governance] = ids;
  const cases = [randomUUID(), randomUUID()];
  const [caseA, caseB] = cases;
  const now = new Date();
  const expiry = new Date(now.getTime() + 60_000);
  let current = now;
  let server;
  try {
    await db.userAccount.createMany({ data: ids.map((id,i)=>({
      id, email: "cloisonnement-" + id + "@example.org",
      role: ["REFERENTE","REFERENTE","DIRECTION","ADMIN_TECHNIQUE","GOUVERNANCE"][i], enabled:true,
    })) });
    await db.caseFile.createMany({ data:[{ id:caseA,referentId:ref }, { id:caseB,referentId:colleague }] });
    const tokens = {};
    for (const id of ids) tokens[id] = (await issueSession({db,userId:id,now})).token;
    server = createApp({ privateDb:db, clock:()=>current }).listen(0,"127.0.0.1");
    await once(server,"listening");
    const root = "http://127.0.0.1:" + server.address().port;
    async function read(id,caseId,status) {
      const response = await fetch(root + "/api/dossiers/" + caseId + "/overview", {
        headers:{ Cookie:COOKIE_NAME + "=" + tokens[id] },
      });
      assert.equal(response.status,status);
      assert.equal(response.headers.get("cache-control"),"no-store");
      const data = await response.json();
      if(status===404) assert.deepEqual(data,{error:"DOSSIER_INDISPONIBLE"});
      else assert.deepEqual(Object.keys(data).sort(),["id","updatedAt","version"]);
      return data;
    }
    await read(ref,caseA,200);
    await read(ref,caseB,404);
    await read(colleague,caseA,404);
    await read(colleague,randomUUID(),404);
    // Les rôles techniques et de gouvernance ne gagnent aucun droit individuel.
    await db.caseAssignment.createMany({data:[technical,governance,direction].map(userId=>({
      caseId:caseA,userId,capability:"SHARED_READ",active:true,
    }))});
    for(const id of [technical,governance,direction]) await read(id,caseA,404);

    const assignment=await db.caseAssignment.create({data:{
      caseId:caseA,userId:colleague,capability:"SHARED_READ",active:true,
    }});
    await read(colleague,caseA,200);
    await db.caseAssignment.update({where:{id:assignment.id},data:{active:false}});
    await read(colleague,caseA,404);

    const grant=await db.temporaryGrant.create({data:{
      caseId:caseA,userId:direction,approvedById:ref,capability:"SHARED_READ",
      reason:"Relais fictif autorisé",startsAt:now,expiresAt:expiry,
    }});
    await read(direction,caseA,200);
    await read(direction,caseB,404);
    current=expiry;
    await read(direction,caseA,404);
    current=now;
    await db.temporaryGrant.update({where:{id:grant.id},data:{revokedAt:now}});
    await read(direction,caseA,404);
    await db.caseFile.update({where:{id:caseA},data:{archivedAt:now}});
    await read(ref,caseA,404);
    assert.equal(await db.auditEvent.count({where:{caseId:caseA,eventType:"CASE_OVERVIEW_READ"}}),3);
  } finally {
    if(server) await new Promise(resolve=>server.close(resolve));
    await db.auditEvent.deleteMany({where:{caseId:{in:cases}}});
    await db.temporaryGrant.deleteMany({where:{caseId:{in:cases}}});
    await db.caseAssignment.deleteMany({where:{caseId:{in:cases}}});
    await db.webSession.deleteMany({where:{userId:{in:ids}}});
    await db.caseFile.deleteMany({where:{id:{in:cases}}});
    await db.userAccount.deleteMany({where:{id:{in:ids}}});
    await db.$disconnect();
  }
});
