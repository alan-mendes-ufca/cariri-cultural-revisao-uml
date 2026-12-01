import crypto from "node:crypto";
import database from "../infra/database.js";
import { UnauthorizedError } from "../infra/errors.js";

// Sessão administrativa aberta pelo UC-038 e exigida por todo caso
// administrativo (RN-023, E1 de UC-034/039/044...).
export default class Sessao {
  static EXPIRATION_IN_MILLISECONDS = 8 * 60 * 60 * 1000; // 8 horas

  constructor(row) {
    this.id = row.id;
    this.token = row.token;
    this.administradorId = row.administrador_id;
    this.inicio = row.inicio;
    this.expiraEm = row.expira_em;
  }

  static create(administradorId) {
    const token = crypto.randomBytes(48).toString("hex");
    const inicio = new Date();
    const expiraEm = new Date(inicio.getTime() + Sessao.EXPIRATION_IN_MILLISECONDS);
    const { lastInsertRowid } = database.run(
      "INSERT INTO sessoes (token, administrador_id, inicio, expira_em) VALUES (?, ?, ?, ?)",
      [token, administradorId, inicio.toISOString(), expiraEm.toISOString()],
    );
    return Sessao.findOneById(Number(lastInsertRowid));
  }

  static findOneById(id) {
    const row = database.get("SELECT * FROM sessoes WHERE id = ?", [id]);
    return row ? new Sessao(row) : null;
  }

  // Lança UnauthorizedError quando o token não existe ou expirou (E1 dos casos administrativos).
  static findOneValidByToken(token) {
    const row = database.get("SELECT * FROM sessoes WHERE token = ? AND expira_em > ?", [
      token,
      new Date().toISOString(),
    ]);
    if (!row) {
      throw new UnauthorizedError({
        message: "Sessão administrativa inexistente ou expirada.",
        action: "Faça login novamente (UC-038).",
        codigo: "E1",
        regra: "RN-023",
      });
    }
    return new Sessao(row);
  }

  static renew(sessaoId) {
    const expiraEm = new Date(Date.now() + Sessao.EXPIRATION_IN_MILLISECONDS).toISOString();
    database.run("UPDATE sessoes SET expira_em = ? WHERE id = ?", [expiraEm, sessaoId]);
    return Sessao.findOneById(sessaoId);
  }

  static expireById(sessaoId) {
    database.run("UPDATE sessoes SET expira_em = ? WHERE id = ?", [new Date(0).toISOString(), sessaoId]);
    return Sessao.findOneById(sessaoId);
  }

  toJSON() {
    return { id: this.id, token: this.token, inicio: this.inicio, expira_em: this.expiraEm };
  }
}
