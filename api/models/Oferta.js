import database from "../infra/database.js";
import { ConflictError, NotFoundError, ValidationError } from "../infra/errors.js";
import AbcLocal from "./AbcLocal.js";
import { EnumEstadoPublicacao } from "./enums.js";
import { dataIso } from "./HorarioFuncionamento.js";

const CAMPOS = {
  titulo: "titulo",
  descricao: "descricao",
  responsavel: "responsavel",
  inicioValidade: "inicio_validade",
  fimValidade: "fim_validade",
};

const DATA = /^\d{4}-\d{2}-\d{2}$/;

// Oferta de um estabelecimento gastronômico: espaço de publicidade do local.
// Composição: só existe vinculada ao estabelecimento (RN-071).
// Ciclo de vida no ST02: PENDENTE ⇄ PUBLICADO → INATIVO (remoção) | ARQUIVADO (validade).
export default class Oferta {
  constructor(row) {
    this.id = row.id;
    this.estabelecimentoId = row.estabelecimento_id;
    this.titulo = row.titulo;
    this.descricao = row.descricao;
    this.responsavel = row.responsavel;
    this.inicioValidade = row.inicio_validade;
    this.fimValidade = row.fim_validade;
    this.estado = row.estado;
  }

  // UC-044 / SEQ06. E2: período inválido. A1: pendente se faltam dados ou o estabelecimento está inativo.
  static create(estabelecimentoId, dados) {
    Oferta.validateRequired(dados);
    const valores = Oferta.colunas(dados);
    const nomes = ["estabelecimento_id", ...Object.keys(valores)];
    const { lastInsertRowid } = database.run(
      `INSERT INTO ofertas (${nomes.join(", ")}) VALUES (${nomes.map(() => "?").join(", ")})`,
      [estabelecimentoId, ...Object.values(valores)],
    );
    const oferta = Oferta.findOneById(Number(lastInsertRowid));
    oferta.updateVisibility();
    return oferta;
  }

  static findOneById(id) {
    const row = database.get("SELECT * FROM ofertas WHERE id = ?", [id]);
    return row ? new Oferta(row) : null;
  }

  static findAllByEstabelecimentoId(estabelecimentoId) {
    return database
      .all("SELECT * FROM ofertas WHERE estabelecimento_id = ? ORDER BY inicio_validade DESC, id DESC", [estabelecimentoId])
      .map((row) => new Oferta(row));
  }

  // UC-045 / SEQ04. ARQUIVADO → PUBLICADO pela edição é transição inválida (ST02).
  static update(id, dados) {
    const oferta = Oferta.findOneById(id);
    if (!oferta) throw new NotFoundError({ message: "Oferta não encontrada.", codigo: "E2" });
    oferta.assertEditavel();
    Oferta.validateRequired({ ...oferta, ...dados });
    const valores = Oferta.colunas(dados, { somenteInformados: true });
    if (Object.keys(valores).length) {
      database.run(
        `UPDATE ofertas SET ${Object.keys(valores).map((c) => `${c} = ?`).join(", ")}, updated_at = ? WHERE id = ?`,
        [...Object.values(valores), new Date().toISOString(), id],
      );
    }
    const atualizada = Oferta.findOneById(id);
    atualizada.updateVisibility();
    return atualizada;
  }

  // UC-046: remoção lógica (RN-075). E2: inexistente, já inativa ou já encerrada.
  static inactivateById(id) {
    const oferta = Oferta.findOneById(id);
    if (!oferta) throw new NotFoundError({ message: "Oferta não encontrada.", codigo: "E2" });
    if (oferta.estado === EnumEstadoPublicacao.INATIVO || oferta.estado === EnumEstadoPublicacao.ARQUIVADO) {
      throw new ConflictError({
        message: `A oferta já está ${oferta.estado.toLowerCase()} e não pode ser removida de novo.`,
        codigo: "E2",
        regra: "ST02",
      });
    }
    oferta.salvarEstado(EnumEstadoPublicacao.INATIVO);
    return oferta;
  }

  // RN-073: ofertas com validade encerrada passam a ARQUIVADO. Retorna quantas mudaram.
  static expireOverdue(dataReferencia = new Date()) {
    const { changes } = database.run(
      "UPDATE ofertas SET estado = 'ARQUIVADO', updated_at = ? WHERE estado IN ('PENDENTE', 'PUBLICADO') AND fim_validade < ?",
      [new Date().toISOString(), dataIso(dataReferencia)],
    );
    return Number(changes);
  }

  static validateRequired(dados) {
    const campos = [];
    if (!String(dados.titulo ?? "").trim()) campos.push("titulo");
    if (!DATA.test(String(dados.inicioValidade ?? ""))) campos.push("inicioValidade");
    if (!DATA.test(String(dados.fimValidade ?? ""))) campos.push("fimValidade");
    if (campos.length) {
      throw new ValidationError({
        message: `Corrija os campos: ${campos.join(", ")}. Datas no formato AAAA-MM-DD.`,
        codigo: "E2",
        regra: "RN-069",
        campos,
      });
    }
    if (dados.fimValidade < dados.inicioValidade) {
      throw new ValidationError({
        message: "O fim da validade é anterior ao início.",
        action: "Corrija o período de validade.",
        codigo: "E2",
        regra: "RN-069",
        campos: ["fimValidade"],
      });
    }
  }

  static colunas(dados, { somenteInformados = false } = {}) {
    const valores = {};
    for (const [campo, coluna] of Object.entries(CAMPOS)) {
      if (somenteInformados && dados[campo] === undefined) continue;
      valores[coluna] = String(dados[campo] ?? "").trim();
    }
    return valores;
  }

  assertEditavel() {
    if (this.estado === EnumEstadoPublicacao.ARQUIVADO) {
      throw new ConflictError({
        message: "A oferta está arquivada (validade encerrada) e não volta a ser publicada pela edição.",
        action: "Cadastre uma nova oferta com outro período de validade.",
        codigo: "TRANSICAO_INVALIDA",
        regra: "ST02",
      });
    }
    if (this.estado === EnumEstadoPublicacao.INATIVO) {
      throw new ConflictError({
        message: "A oferta foi removida e não pode ser editada.",
        codigo: "TRANSICAO_INVALIDA",
        regra: "ST02",
      });
    }
  }

  // RN-069: título, descrição, responsável e período de validade.
  getMissingData() {
    const faltando = [];
    if (!this.descricao?.trim()) faltando.push("descrição");
    if (!this.responsavel?.trim()) faltando.push("responsável");
    return faltando;
  }

  isValidAt(data = new Date()) {
    const dia = dataIso(data);
    return this.inicioValidade <= dia && dia <= this.fimValidade;
  }

  getEstabelecimento() {
    return AbcLocal.findOneById(this.estabelecimentoId);
  }

  // Estado conforme o ST02. INATIVO e ARQUIVADO são finais.
  updateVisibility() {
    if (this.estado === EnumEstadoPublicacao.INATIVO || this.estado === EnumEstadoPublicacao.ARQUIVADO) {
      return this.estado;
    }
    let novo;
    if (this.fimValidade < dataIso(new Date())) {
      novo = EnumEstadoPublicacao.ARQUIVADO; // RN-073
    } else if (this.getMissingData().length === 0 && (this.getEstabelecimento()?.isAtivo() ?? false)) {
      novo = EnumEstadoPublicacao.PUBLICADO;
    } else {
      novo = EnumEstadoPublicacao.PENDENTE; // A1, RN-069, RN-072
    }
    this.salvarEstado(novo);
    return this.estado;
  }

  getPendencias() {
    const pendencias = this.getMissingData();
    if (!(this.getEstabelecimento()?.isAtivo() ?? false)) pendencias.push("estabelecimento ativo");
    return pendencias;
  }

  salvarEstado(estado) {
    if (estado === this.estado) return;
    database.run("UPDATE ofertas SET estado = ?, updated_at = ? WHERE id = ?", [estado, new Date().toISOString(), this.id]);
    this.estado = estado;
  }

  toJSON() {
    return {
      id: this.id,
      estabelecimento_id: this.estabelecimentoId,
      titulo: this.titulo,
      descricao: this.descricao,
      responsavel: this.responsavel,
      inicio_validade: this.inicioValidade,
      fim_validade: this.fimValidade,
      estado: this.estado,
      vigente: this.isValidAt(),
    };
  }
}
