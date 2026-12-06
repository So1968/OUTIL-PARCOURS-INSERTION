import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseAuthMaintenanceOptions } from "../src/authMaintenanceCli.js";

const env = { ARTAG_PRIVATE_RECIPE_GATE: "1", DATABASE_URL: "fictif" };
test("la maintenance compte par défaut et exige un accord distinct pour supprimer", () => {
  assert.deepEqual(parseAuthMaintenanceOptions([], env), { apply: false });
  assert.deepEqual(parseAuthMaintenanceOptions(["--dry-run"], env), { apply: false });
  assert.throws(() => parseAuthMaintenanceOptions(["--apply"], env), /CONFIRMATION_REQUISE/);
  assert.deepEqual(parseAuthMaintenanceOptions(["--apply"], { ...env, ARTAG_CONFIRM_AUTH_PRUNE: "1" }), { apply: true });
});
test("les arguments incompatibles et le mode production sont refusés", () => {
  for (const args of [["--apply","--dry-run"], ["--dry-run","--dry-run"], ["--autre"]]) {
    assert.throws(() => parseAuthMaintenanceOptions(args, env), /OPTION_INVALIDE/);
  }
  assert.throws(() => parseAuthMaintenanceOptions([], { ...env, NODE_ENV: "production" }), /PRODUCTION_INTERDITE/);
  assert.throws(() => parseAuthMaintenanceOptions([], { ...env, ARTAG_PRIVATE_RECIPE_GATE: "0" }), /RECETTE_REQUISE/);
  assert.throws(() => parseAuthMaintenanceOptions([], { ...env, DATABASE_URL: "" }), /BASE_REQUISE/);
});
test("le programme refuse une suppression sans accord avant toute connexion et ne révèle pas la configuration", () => {
  const program = fileURLToPath(new URL("../scripts/pruneAuthState.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [program,"--apply"], { encoding:"utf8", env:{ ...process.env, ...env, NODE_ENV:"test", ARTAG_CONFIRM_AUTH_PRUNE:"0" } });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /Maintenance des sessions non confirmée/);
  assert.ok(!result.stderr.includes("fictif"));
});
