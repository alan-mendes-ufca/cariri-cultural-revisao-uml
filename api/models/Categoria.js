import database from "../infra/database.js";
import { ValidationError } from "../infra/errors.js";

// Taxonomia controlada (RN-004, RN-005): só categorias aprovadas entram nos filtros.
export default class Categoria {
  constructor({ id, nome, aprovada = true }) {
    this.id = id;
    this.nome = nome;
    this.aprovada = Boolean(aprovada);
  }

  static findAllApproved() {
    return database
      .all("SELECT * FROM categorias WHERE aprovada = 1 ORDER BY nome")
      .map((row) => new Categoria(row));
  }

  static findOneById(id) {
    const row = database.get("SELECT * FROM categorias WHERE id = ?", [id]);
    return row ? new Categoria(row) : null;
  }

  // classificado em (1..*): categorias de um local.
  static findAllByLocalId(localId) {
    return database
      .all(
        `SELECT c.* FROM categorias c
         JOIN locais_categorias lc ON lc.categoria_id = c.id
         WHERE lc.local_id = ? ORDER BY c.nome`,
        [localId],
      )
      .map((row) => new Categoria(row));
  }

  // UC-069 E1: valor fora do domínio aprovado. Rejeita a busca e indica os valores válidos.
  static validateApproved(nomes) {
    return nomes.map((nome) => {
      const row = database.get("SELECT * FROM categorias WHERE nome = ? COLLATE NOCASE", [nome]);
      if (!row || !row.aprovada) {
        const aprovadas = Categoria.findAllApproved().map((c) => c.nome);
        throw new ValidationError({
          message: `A categoria "${nome}" não faz parte da taxonomia aprovada.`,
          action: `Use uma destas categorias: ${aprovadas.join(", ")}.`,
          codigo: "E1",
          regra: "RN-004",
          campos: ["categorias"],
        });
      }
      return new Categoria(row);
    });
  }

  static create({ nome, aprovada = true }) {
    const { lastInsertRowid } = database.run("INSERT INTO categorias (nome, aprovada) VALUES (?, ?)", [
      nome,
      aprovada ? 1 : 0,
    ]);
    return Categoria.findOneById(Number(lastInsertRowid));
  }

  toJSON() {
    return { id: this.id, nome: this.nome, aprovada: this.aprovada };
  }
}
