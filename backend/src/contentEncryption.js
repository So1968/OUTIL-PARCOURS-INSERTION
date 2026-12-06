import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Brique isolée de recette : ni accès PostgreSQL, ni secret dans le code,
// ni intégration aux services métier. Les clés sont injectées par un fournisseur
// serveur futur, jamais par un navigateur. Aucun repli vers du texte en clair.
const ALGORITHM = "aes-256-gcm";
const KEY_ID = /^[a-zA-Z0-9_-]{1,64}$/;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const FIELD = /^[a-zA-Z][a-zA-Z0-9_.-]{0,79}$/;
const MAX_BYTES = 65536;
const ENVELOPE_KEYS = ["version","keyId","nonce","ciphertext","tag"];
const CONTEXT_KEYS = ["caseId","recordId","field","revision"];

export class ContentEncryptionError extends Error {
  constructor() {
    super("CONTENU_CHIFFRE_INDISPONIBLE");
    this.name = "ContentEncryptionError";
  }
}
function requireCondition(condition) {
  if (!condition) throw new ContentEncryptionError();
}
function exactKeys(value, keys) {
  return value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(value).length === keys.length
    && keys.every(key => Object.hasOwn(value,key));
}
function bytes(value, maxLength, exactLength) {
  requireCondition(typeof value === "string" && value.length <= Math.ceil(maxLength * 4 / 3)
    && /^[A-Za-z0-9_-]*$/.test(value));
  const decoded = Buffer.from(value,"base64url");
  requireCondition(decoded.toString("base64url") === value && decoded.length <= maxLength
    && (exactLength === undefined || decoded.length === exactLength));
  return decoded;
}
function associatedData(context, keyId) {
  requireCondition(exactKeys(context,CONTEXT_KEYS)
    && typeof context.caseId === "string" && UUID.test(context.caseId)
    && typeof context.recordId === "string" && UUID.test(context.recordId)
    && typeof context.field === "string" && FIELD.test(context.field)
    && Number.isSafeInteger(context.revision) && context.revision >= 0);
  // Ordre et format stables ; empêche une substitution entre dossiers,
  // enregistrements, champs, révisions et identifiants de clé.
  return Buffer.from(JSON.stringify(["artag-content",1,keyId,context.caseId,
    context.recordId,context.field,context.revision]),"utf8");
}

export function createContentEncryption({ activeKeyId, keys } = {}) {
  requireCondition(typeof activeKeyId === "string" && KEY_ID.test(activeKeyId)
    && keys instanceof Map && keys.size > 0 && keys.has(activeKeyId));
  const registry = new Map();
  for (const [id,key] of keys) {
    requireCondition(typeof id === "string" && KEY_ID.test(id)
      && Buffer.isBuffer(key) && key.length === 32);
    registry.set(id,Buffer.from(key));
  }
  function encrypt(plaintext,context) {
    try {
      requireCondition(typeof plaintext === "string" && plaintext.isWellFormed()
        && Buffer.byteLength(plaintext,"utf8") <= MAX_BYTES);
      const aad = associatedData(context,activeKeyId);
      const nonce = randomBytes(12);
      const cipher = createCipheriv(ALGORITHM,registry.get(activeKeyId),nonce,{authTagLength:16});
      cipher.setAAD(aad);
      const ciphertext = Buffer.concat([cipher.update(plaintext,"utf8"),cipher.final()]);
      return Object.freeze({
        version:1,keyId:activeKeyId,nonce:nonce.toString("base64url"),
        ciphertext:ciphertext.toString("base64url"),tag:cipher.getAuthTag().toString("base64url"),
      });
    } catch { throw new ContentEncryptionError(); }
  }
  function decrypt(envelope,context) {
    try {
      requireCondition(exactKeys(envelope,ENVELOPE_KEYS) && envelope.version === 1
        && typeof envelope.keyId === "string" && KEY_ID.test(envelope.keyId)
        && registry.has(envelope.keyId));
      const nonce = bytes(envelope.nonce,12,12);
      const ciphertext = bytes(envelope.ciphertext,MAX_BYTES);
      const tag = bytes(envelope.tag,16,16);
      const aad = associatedData(context,envelope.keyId);
      const decipher = createDecipheriv(ALGORITHM,registry.get(envelope.keyId),nonce,{authTagLength:16});
      decipher.setAAD(aad);
      decipher.setAuthTag(tag);
      const plaintext = Buffer.concat([decipher.update(ciphertext),decipher.final()]);
      return new TextDecoder("utf-8",{fatal:true}).decode(plaintext);
    } catch { throw new ContentEncryptionError(); }
  }
  // Rotation sur demande explicite ; ne modifie aucun enregistrement.
  // Une enveloppe déjà sur la clé active est néanmoins authentifiée.
  function reencrypt(envelope,context) {
    const plaintext = decrypt(envelope,context);
    return encrypt(plaintext,context);
  }
  return Object.freeze({ encrypt,decrypt,reencrypt });
}
