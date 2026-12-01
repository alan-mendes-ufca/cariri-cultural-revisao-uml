import database from "../infra/database.js";

export default class Imagem {
  constructor({ id, url, legenda = "", dataRegistro = null, fotoReal = true }) {
    this.id = id;
    this.url = url;
    this.legenda = legenda;
    this.dataRegistro = dataRegistro;
    this.fotoReal = Boolean(fotoReal);
  }

  static fromRow(row) {
    return new Imagem({
      id: row.id,
      url: row.url,
      legenda: row.legenda,
      dataRegistro: row.data_registro,
      fotoReal: row.foto_real,
    });
  }

  // dados: { url, legenda?, fotoReal?, localId? | atracaoId? }
  static create(dados) {
    const { lastInsertRowid } = database.run(
      "INSERT INTO imagens (local_id, atracao_id, url, legenda, foto_real) VALUES (?, ?, ?, ?, ?)",
      [dados.localId ?? null, dados.atracaoId ?? null, dados.url, dados.legenda ?? "", dados.fotoReal === false ? 0 : 1],
    );
    return Imagem.fromRow(database.get("SELECT * FROM imagens WHERE id = ?", [Number(lastInsertRowid)]));
  }

  static findAllByLocalId(localId) {
    return database.all("SELECT * FROM imagens WHERE local_id = ? ORDER BY id", [localId]).map(Imagem.fromRow);
  }

  // RN-014: pelo menos três fotos reais para publicar.
  static countRealPhotosByLocalId(localId) {
    return database.get("SELECT COUNT(*) AS total FROM imagens WHERE local_id = ? AND foto_real = 1", [localId])
      .total;
  }

  toJSON() {
    return { id: this.id, url: this.url, legenda: this.legenda, foto_real: this.fotoReal };
  }
}
