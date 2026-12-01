// Executa os arquivos .sql de infra/migrations em ordem e registra os aplicados
// na tabela _migrations. Faz o papel do node-pg-migrate usado no nextlab.

import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import database from "../infra/database.js";

const MIGRATIONS_DIR = resolve("infra", "migrations");

function ensureMigrationsTable() {
  database.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name TEXT PRIMARY KEY,
      run_on TEXT NOT NULL
    );
  `);
}

function listAll() {
  return readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
}

function listPendingMigrations() {
  ensureMigrationsTable();
  const applied = new Set(database.all("SELECT name FROM _migrations").map((row) => row.name));
  return listAll().filter((name) => !applied.has(name));
}

function runPendingMigrations() {
  const pending = listPendingMigrations();
  // As tabelas se referenciam entre os dois arquivos, então as chaves
  // estrangeiras só são conferidas no fim da transação.
  database.exec("PRAGMA foreign_keys = OFF;");
  try {
    database.transaction(() => {
      for (const name of pending) {
        database.exec(readFileSync(resolve(MIGRATIONS_DIR, name), "utf8"));
        database.run("INSERT INTO _migrations (name, run_on) VALUES (?, ?)", [name, new Date().toISOString()]);
      }
    });
  } finally {
    database.exec("PRAGMA foreign_keys = ON;");
  }
  return pending;
}

const migrator = {
  listPendingMigrations,
  runPendingMigrations,
};

export default migrator;
