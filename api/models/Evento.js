import database from "../infra/database.js";
import { ConflictError, ValidationError } from "../infra/errors.js";
import AbcLocal from "./AbcLocal.js";
import { EnumEstadoPublicacao } from "./enums.js";

const { PENDENTE, PUBLICADO, ARQUIVADO } = EnumEstadoPublicacao;

// Programação pontual (festa, show, encontro). Pode ser sediada por um equipamento
// ou estabelecimento (associação "sedia", 0..1) ou acontecer por conta própria,
// como numa praça. Restrição do CLS01: {a sede não é um Evento}.
//
// Ciclo de vida no ST04 (estados de EnumEstadoPublicacao):
//   PENDENTE  faltam dados mínimos ou a sede não está publicada
//   PUBLICADO na agenda pública até o fim do período
//   ARQUIVADO o período terminou (RN-084), por expireFinished
//   INATIVO   cancelado pelo administrador
export default class Evento extends AbcLocal {
  static TIPO = "Evento";

  constructor(row) {
    super(row);
    this.inicio = row.inicio;
    this.fim = row.fim;
    this.programacaoMusical = row.programacao_musical;
    this.localSedeId = row.local_sede_id;
  }

  // UC-090: valida período e sede (E2, E3), registra e publica ou deixa pendente (A1).
  static create(dados, agora = new Date()) {
    AbcLocal.validateRequired(dados);
    Evento.validatePeriodo(dados.inicio, dados.fim, agora);
    if (dados.localSedeId) Evento.validateSede(dados.localSedeId);
    const id = AbcLocal.insert(Evento.TIPO, dados, {
      inicio: new Date(dados.inicio).toISOString(), // ISO em UTC: expireFinished compara texto
      fim: new Date(dados.fim).toISOString(),
      programacao_musical: dados.programacaoMusical ?? null,
      local_sede_id: dados.localSedeId ?? null,
    });
    const evento = AbcLocal.findOneById(id);
    evento.updateVisibility();
    return evento;
  }

  // UC-090 E2: período obrigatório, fim depois do início e ainda não encerrado.
  static validatePeriodo(inicio, fim, agora = new Date()) {
    const erro = (message, campos) => new ValidationError({ message, codigo: "E2", campos });
    const dInicio = new Date(inicio ?? "");
    const dFim = new Date(fim ?? "");
    const campos = [];
    if (!inicio || Number.isNaN(dInicio.getTime())) campos.push("inicio");
    if (!fim || Number.isNaN(dFim.getTime())) campos.push("fim");
    if (campos.length) throw erro("Informe início e fim do evento (data e hora).", campos);
    if (dFim <= dInicio) throw erro("O fim do evento precisa ser depois do início.", ["fim"]);
    if (dFim < agora) throw erro("O evento já terminou: o fim informado está no passado.", ["fim"]);
  }

  // Restrição do CLS01 {a sede não é um Evento} (UC-090 E3).
  static validateSede(localSedeId) {
    const sede = AbcLocal.findOneById(localSedeId);
    if (!sede || sede instanceof Evento) {
      throw new ValidationError({
        message: "A sede precisa ser um equipamento cultural ou estabelecimento gastronômico cadastrado.",
        action: "Escolha outro local como sede ou cadastre o evento sem sede.",
        codigo: "E3",
        campos: ["localSedeId"],
      });
    }
    return sede;
  }

  static findAllByPeriodo(inicio, fim) {
    return database
      .all(
        "SELECT * FROM locais WHERE tipo_local = 'Evento' AND estado = 'PUBLICADO' AND inicio <= ? AND fim >= ? ORDER BY inicio",
        [fim, inicio],
      )
      .map(AbcLocal.fromRow);
  }

  // Todos os eventos de uma sede, em qualquer estado (visão do administrador).
  static findAllByLocalId(localId) {
    return database
      .all("SELECT * FROM locais WHERE tipo_local = 'Evento' AND local_sede_id = ? ORDER BY inicio", [localId])
      .map(AbcLocal.fromRow);
  }

  static findAll() {
    return database.all("SELECT * FROM locais WHERE tipo_local = 'Evento' ORDER BY inicio").map(AbcLocal.fromRow);
  }

  // UC-009: agenda pública geral (chip "Eventos"), só eventos publicados, por data.
  static findAllAgenda() {
    return database
      .all("SELECT * FROM locais WHERE tipo_local = 'Evento' AND estado = ? ORDER BY inicio", [PUBLICADO])
      .map(AbcLocal.fromRow);
  }

  // UC-009: agenda pública de uma sede, só eventos publicados (A2 / RN-084).
  static findAllPublishedByLocalId(localId) {
    return database
      .all("SELECT * FROM locais WHERE tipo_local = 'Evento' AND local_sede_id = ? AND estado = ? ORDER BY inicio", [
        localId,
        PUBLICADO,
      ])
      .map(AbcLocal.fromRow);
  }

  // RN-084: evento encerrado sai da agenda. Chamado pelo middleware
  // controller.expireEventos antes das rotas que exibem locais e eventos.
  static expireFinished(dataReferencia = new Date()) {
    const { changes } = database.run(
      "UPDATE locais SET estado = ?, updated_at = ? WHERE tipo_local = 'Evento' AND estado IN (?, ?) AND fim < ?",
      [ARQUIVADO, new Date().toISOString(), PUBLICADO, PENDENTE, dataReferencia.toISOString()],
    );
    return Number(changes);
  }

  getSede() {
    return this.localSedeId ? AbcLocal.findOneById(this.localSedeId) : null;
  }

  isFinished(dataReferencia = new Date()) {
    return new Date(this.fim) < dataReferencia;
  }

  // Dados mínimos do evento. Não usa horário semanal nem a RN-014 (que trata de
  // locais, atrações e equipamentos). Com sede, o endereço vem dela.
  getMissingData() {
    const sede = this.getSede();
    const faltando = super
      .getMissingData()
      .filter((item) => item !== "horários de funcionamento" && !item.startsWith("fotos reais"))
      .filter((item) => !(sede && item === "endereço"));
    if (!this.inicio || !this.fim) faltando.push("período do evento");
    // UC-009 E1 / RN-071: a sede precisa estar publicada para o evento aparecer.
    if (sede && sede.estado !== PUBLICADO) faltando.push("sede publicada");
    return faltando;
  }

  // ST04: evento encerrado não volta a ser publicado.
  publish() {
    if (this.estado === ARQUIVADO) {
      throw new ConflictError({
        message: "Um evento encerrado não pode ser publicado de novo.",
        action: "Cadastre um novo evento com outro período.",
        codigo: "TRANSICAO_INVALIDA",
        regra: "ST04",
      });
    }
    return super.publish();
  }

  // ST04 "cancelar". Encerrado não pode ser cancelado.
  inactivate() {
    if (this.estado === ARQUIVADO) {
      throw new ConflictError({ message: "O evento já terminou.", codigo: "TRANSICAO_INVALIDA", regra: "ST04" });
    }
    return super.inactivate();
  }

  // Um evento não sedia outro evento (CLS01): não tem agenda própria.
  findAllEventosAgenda() {
    return [];
  }

  aoMudarEstado() {}

  isOpenAt(dataHora) {
    return new Date(this.inicio) <= dataHora && dataHora <= new Date(this.fim);
  }

  toResumo() {
    return { ...super.toResumo(), inicio: this.inicio, fim: this.fim };
  }

  toPerfil(agora = new Date()) {
    const sede = this.getSede();
    return {
      ...super.toPerfil(agora),
      endereco: this.endereco || sede?.endereco || "",
      inicio: this.inicio,
      fim: this.fim,
      programacao_musical: this.programacaoMusical,
      local_sede_id: this.localSedeId,
      sede: sede ? { id: sede.id, nome: sede.nome, publicado: sede.estado === PUBLICADO } : null,
    };
  }
}

AbcLocal.registrarTipo(Evento.TIPO, Evento);
