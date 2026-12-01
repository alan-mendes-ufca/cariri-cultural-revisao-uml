// Apaga o arquivo do banco SQLite (e os arquivos -wal/-shm) para começar do zero.
import { rmSync } from "node:fs";
import database from "../database.js";

const path = database.getDatabasePath();
for (const sufixo of ["", "-wal", "-shm"]) rmSync(path + sufixo, { force: true });
console.log(`Banco apagado: ${path}`);
