import database from "../infra/database.js";

// RN-076: toda operação administrativa registra responsável, data e hora,
// tipo de ação e recurso afetado. RN-075: conteudoAnterior guarda o histórico.
export default class RegistroAuditoria {
  constructor(row) {
    this.id = row.id;
    this.administradorId = row.administrador_id;
    this.dataHora = row.data_hora;
    this.tipoAcao = row.tipo_acao;
    this.recursoAfetado = row.recurso_afetado;
    this.idRecurso = row.id_recurso;
    this.conteudoAnterior = row.conteudo_anterior ? JSON.parse(row.conteudo_anterior) : null;
  }

  static create(administradorId, tipoAcao, recursoAfetado, idRecurso, conteudoAnterior = null) {
    const { lastInsertRowid } = database.run(
      `INSERT INTO registros_auditoria
        (administrador_id, data_hora, tipo_acao, recurso_afetado, id_recurso, conteudo_anterior)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        administradorId,
        new Date().toISOString(),
        tipoAcao,
        recursoAfetado,
        idRecurso,
        conteudoAnterior ? JSON.stringify(conteudoAnterior) : null,
      ],
    );
    return new RegistroAuditoria(
      database.get("SELECT * FROM registros_auditoria WHERE id = ?", [Number(lastInsertRowid)]),
    );
  }

  static findAllByRecurso(recursoAfetado, idRecurso) {
    return database
      .all("SELECT * FROM registros_auditoria WHERE recurso_afetado = ? AND id_recurso = ? ORDER BY id", [
        recursoAfetado,
        idRecurso,
      ])
      .map((row) => new RegistroAuditoria(row));
  }

  toJSON() {
    return {
      id: this.id,
      administrador_id: this.administradorId,
      data_hora: this.dataHora,
      tipo_acao: this.tipoAcao,
      recurso_afetado: this.recursoAfetado,
      id_recurso: this.idRecurso,
      conteudo_anterior: this.conteudoAnterior,
    };
  }
}
