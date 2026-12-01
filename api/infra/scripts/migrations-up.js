import migrator from "../../models/migrator.js";

const aplicadas = migrator.runPendingMigrations();
console.log(aplicadas.length ? `Migrations aplicadas: ${aplicadas.join(", ")}` : "Nenhuma migration pendente.");
