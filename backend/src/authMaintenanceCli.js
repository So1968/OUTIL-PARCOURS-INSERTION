// Garde-fous du programme de maintenance, indépendants du client Prisma.
// Le mode d'exploitation reste interdit ; aucun planificateur n'est activé.
export function parseAuthMaintenanceOptions(args, env) {
  if (env.NODE_ENV === "production") throw new Error("AUTH_PRUNE_PRODUCTION_INTERDITE");
  if (env.ARTAG_PRIVATE_RECIPE_GATE !== "1") throw new Error("AUTH_PRUNE_RECETTE_REQUISE");
  if (!env.DATABASE_URL?.trim()) throw new Error("AUTH_PRUNE_BASE_REQUISE");
  if (!Array.isArray(args) || args.length > 1 || args.some(arg => !["--apply", "--dry-run"].includes(arg))) {
    throw new Error("AUTH_PRUNE_OPTION_INVALIDE");
  }
  const apply = args[0] === "--apply";
  if (apply && env.ARTAG_CONFIRM_AUTH_PRUNE !== "1") throw new Error("AUTH_PRUNE_CONFIRMATION_REQUISE");
  return { apply };
}
