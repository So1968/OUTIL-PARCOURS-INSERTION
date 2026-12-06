import { parseAuthMaintenanceOptions } from "../src/authMaintenanceCli.js";
import { inspectAuthState, pruneAuthState } from "../src/authMaintenance.js";

async function run() {
  // process.argv contient aussi l'exécutable et le chemin du programme.
  const { apply } = parseAuthMaintenanceOptions(process.argv.slice(2), process.env);
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient();
  try {
    const result = apply ? await pruneAuthState({ db }) : await inspectAuthState({ db });
    process.stdout.write(JSON.stringify(result) + "\n");
  } finally {
    await db.$disconnect();
  }
}

run().catch(() => {
  // Les erreurs du pilote peuvent contenir des URL ou des identifiants :
  // ne jamais les afficher dans les journaux d'exploitation.
  process.stderr.write("Maintenance des sessions non confirmée. Vérifier les options, les verrous de recette et la connexion autorisée.\n");
  process.exitCode = 1;
});
