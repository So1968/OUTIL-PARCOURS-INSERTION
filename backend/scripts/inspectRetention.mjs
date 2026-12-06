import { parseInventoryOptions, inspectCaseRetention } from "../src/retentionInventory.js";

async function run() {
  const cutoff = parseInventoryOptions(process.argv.slice(2), process.env);
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient();
  try {
    const result = await inspectCaseRetention({ db, archivesBefore: cutoff.toISOString().slice(0, 10) });
    process.stdout.write(JSON.stringify(result) + "\n");
  } finally {
    await db.$disconnect();
  }
}
run().catch(() => {
  process.stderr.write("Inventaire de conservation non confirmé. Vérifier la date, la configuration et la recette autorisée.\n");
  process.exitCode = 1;
});
