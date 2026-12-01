// Acesso ao SQLite com o módulo nativo do Node (node:sqlite), sem dependência
// nativa extra. Equivale ao infra/database.js do nextlab, que usa PostgreSQL.

import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { ServicesError } from "./errors.js";

let connection = null;

function getDatabasePath() {
  return resolve(process.env.DATABASE_PATH || "infra/data/cariri-cultural.db");
}

function getConnection() {
  if (connection) return connection;
  const path = getDatabasePath();
  mkdirSync(dirname(path), { recursive: true });
  connection = new DatabaseSync(path);
  connection.exec("PRAGMA journal_mode = WAL;");
  connection.exec("PRAGMA foreign_keys = ON;");
  connection.exec("PRAGMA busy_timeout = 5000;");
  return connection;
}

function close() {
  connection?.close();
  connection = null;
}

function wrap(fn) {
  try {
    return fn();
  } catch (error) {
    throw new ServicesError({
      message: "Erro de conexão no banco ou na query.",
      cause: error,
    });
  }
}

// Retorna todas as linhas.
function all(sql, params = []) {
  return wrap(() => getConnection().prepare(sql).all(...params));
}

// Retorna a primeira linha ou undefined.
function get(sql, params = []) {
  return wrap(() => getConnection().prepare(sql).get(...params));
}

// INSERT/UPDATE/DELETE: retorna { changes, lastInsertRowid }.
function run(sql, params = []) {
  return wrap(() => getConnection().prepare(sql).run(...params));
}

function exec(sql) {
  return wrap(() => getConnection().exec(sql));
}

// Executa fn dentro de uma transação. Se fn lançar erro, desfaz tudo.
function transaction(fn) {
  const db = getConnection();
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function updatedAt() {
  return new Date().toISOString();
}

function sqliteVersion() {
  return get("SELECT sqlite_version() AS version").version;
}

const database = {
  getConnection,
  getDatabasePath,
  close,
  all,
  get,
  run,
  exec,
  transaction,
  updatedAt,
  sqliteVersion,
};

export default database;
