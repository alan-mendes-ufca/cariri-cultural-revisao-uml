import database from "../infra/database.js";
import AbcLocal from "./AbcLocal.js";

// Programação pontual (festa, encontro). Pode ser sediada por outro local
// (associação "sedia", opcional). Nenhum caso do recorte cadastra eventos:
// eles entram pelo seed e aparecem na busca (UC-004) e no calendário (UC-009).
export default class Evento extends AbcLocal {
  static TIPO = "Evento";

  constructor(row) {
    super(row);
    this.inicio = row.inicio;
    this.fim = row.fim;
    this.programacaoMusical = row.programacao_musical;
    this.localSedeId = row.local_sede_id;
  }

  static create(dados) {
    AbcLocal.validateRequired(dados);
    const id = AbcLocal.insert(Evento.TIPO, dados, {
      inicio: dados.inicio,
      fim: dados.fim,
      programacao_musical: dados.programacaoMusical ?? null,
      local_sede_id: dados.localSedeId ?? null,
    });
    const evento = AbcLocal.findOneById(id);
    evento.publish();
    return evento;
  }

  static findAllByPeriodo(inicio, fim) {
    return database
      .all(
        "SELECT * FROM locais WHERE tipo_local = 'Evento' AND estado = 'PUBLICADO' AND inicio <= ? AND fim >= ? ORDER BY inicio",
        [fim, inicio],
      )
      .map(AbcLocal.fromRow);
  }

  static findAllByLocalId(localId) {
    return database
      .all("SELECT * FROM locais WHERE tipo_local = 'Evento' AND local_sede_id = ? ORDER BY inicio", [localId])
      .map(AbcLocal.fromRow);
  }

  // Eventos encerrados saem do catálogo público.
  static expireFinished(dataReferencia = new Date()) {
    const { changes } = database.run(
      "UPDATE locais SET estado = 'ARQUIVADO' WHERE tipo_local = 'Evento' AND estado = 'PUBLICADO' AND fim < ?",
      [dataReferencia.toISOString()],
    );
    return Number(changes);
  }

  isFinished(dataReferencia = new Date()) {
    return new Date(this.fim) < dataReferencia;
  }

  // Evento tem período em vez de horário semanal.
  getMissingData() {
    const faltando = super.getMissingData().filter((item) => item !== "horários de funcionamento");
    if (!this.inicio || !this.fim) faltando.push("período do evento");
    return faltando;
  }

  isOpenAt(dataHora) {
    return new Date(this.inicio) <= dataHora && dataHora <= new Date(this.fim);
  }

  toPerfil(agora = new Date()) {
    return {
      ...super.toPerfil(agora),
      inicio: this.inicio,
      fim: this.fim,
      programacao_musical: this.programacaoMusical,
      local_sede_id: this.localSedeId,
    };
  }
}

AbcLocal.registrarTipo(Evento.TIPO, Evento);
