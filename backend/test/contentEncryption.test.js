import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { createContentEncryption, ContentEncryptionError } from "../src/contentEncryption.js";

const context = {caseId:randomUUID(),recordId:randomUUID(),field:"note.content",revision:1};
const plaintext = "Écrit fictif — écoute et accompagnement. 🌿";
function fixture() {
  const keys = new Map([["recette-a",randomBytes(32)],["recette-b",randomBytes(32)]]);
  const a = createContentEncryption({activeKeyId:"recette-a",keys});
  const b = createContentEncryption({activeKeyId:"recette-b",keys});
  return {keys,a,b};
}
function alter(value) {
  const decoded = Buffer.from(value,"base64url");
  decoded[0] ^= 1;
  return decoded.toString("base64url");
}
test("aller-retour UTF-8 et nonces aléatoires, sans texte clair dans l'enveloppe", () => {
  const {a} = fixture();
  const first = a.encrypt(plaintext,context);
  const second = a.encrypt(plaintext,context);
  assert.notEqual(first.nonce,second.nonce);
  assert.notEqual(first.ciphertext,second.ciphertext);
  assert.equal(first.version,1);
  assert.equal(first.keyId,"recette-a");
  assert.ok(!JSON.stringify(first).includes(plaintext));
  assert.equal(a.decrypt(first,context),plaintext);
  assert.equal(a.decrypt(a.encrypt("",context),context),"");
});
test("refuse les altérations et toute substitution de contexte", () => {
  const {a} = fixture();
  const encrypted = a.encrypt(plaintext,context);
  for (const field of ["nonce","tag","ciphertext"]) {
    assert.throws(()=>a.decrypt({...encrypted,[field]:alter(encrypted[field])},context),ContentEncryptionError);
  }
  for (const changed of [{caseId:randomUUID()},{recordId:randomUUID()},{field:"note.previous"},{revision:2}]) {
    assert.throws(()=>a.decrypt(encrypted,{...context,...changed}),ContentEncryptionError);
  }
  assert.throws(()=>a.decrypt({...encrypted,keyId:"recette-b"},context),ContentEncryptionError);
  assert.throws(()=>a.decrypt({...encrypted,version:2},context),ContentEncryptionError);
  assert.throws(()=>a.decrypt({...encrypted,tag:encrypted.tag+"="},context),ContentEncryptionError);
  assert.throws(()=>a.decrypt({...encrypted,extra:plaintext},context),ContentEncryptionError);
  assert.throws(()=>a.decrypt(plaintext,context),ContentEncryptionError);
});
test("rotation explicite et lecture des versions anciennes avec leur clé", () => {
  const {keys,a,b} = fixture();
  const first = a.encrypt(plaintext,context);
  assert.equal(b.decrypt(first,context),plaintext);
  const rotated = b.reencrypt(first,context);
  assert.equal(rotated.keyId,"recette-b");
  assert.notEqual(rotated.ciphertext,first.ciphertext);
  const withoutOld = createContentEncryption({activeKeyId:"recette-b",keys:new Map([["recette-b",keys.get("recette-b")]])});
  assert.equal(withoutOld.decrypt(rotated,context),plaintext);
  assert.throws(()=>withoutOld.decrypt(first,context),ContentEncryptionError);
  assert.equal(a.decrypt(first,context),plaintext);
  assert.throws(()=>b.reencrypt({...first,tag:alter(first.tag)},context),ContentEncryptionError);
});
test("refuse une clé absente, trop courte, un contexte incomplet et une charge excessive", () => {
  assert.throws(()=>createContentEncryption({activeKeyId:"a",keys:new Map()}),ContentEncryptionError);
  assert.throws(()=>createContentEncryption({activeKeyId:"a",keys:new Map([["a",randomBytes(31)]])}),ContentEncryptionError);
  const {a} = fixture();
  assert.throws(()=>a.encrypt(plaintext,{...context,revision:-1}),ContentEncryptionError);
  assert.throws(()=>a.encrypt(plaintext,{caseId:context.caseId}),ContentEncryptionError);
  assert.throws(()=>a.encrypt("é".repeat(32769),context),ContentEncryptionError);
  assert.throws(()=>a.encrypt({},context),ContentEncryptionError);
});
test("les clés injectées sont copiées et aucune erreur n'expose le contenu", () => {
  const key = randomBytes(32);
  const box = createContentEncryption({activeKeyId:"recette",keys:new Map([["recette",key]])});
  const encrypted = box.encrypt(plaintext,context);
  key.fill(0);
  assert.equal(box.decrypt(encrypted,context),plaintext);
  assert.throws(()=>box.decrypt({...encrypted,tag:alter(encrypted.tag)},context),
    error=>error instanceof ContentEncryptionError && error.message==="CONTENU_CHIFFRE_INDISPONIBLE");
});
