import database from "../infra/database.js";
import { ConflictError, NotFoundError, ValidationError } from "../infra/errors.js";
import AbcLocal from "./AbcLocal.js";
import { EnumEstadoPublicacao } from "./enums.js";

const CAMPOS = {
  titulo: "titulo",
  descricao: "descricao",
  horariosVisitacao: "horarios_visitacao",
  localizacao: "localizacao",
  valorIngresso: "valor_ingresso",
  acessibilidade: "acessibilidade",
  adequacaoInfantil: "adequacao_infantil",
  segurancaEntorno: "seguranca_entorno",
  contato: "contato",
};

// Atração de um equipamento cultural. Composição: só existe vinculada ao
// equipamento (RN-071). UC-039 (cadastrar), UC-040 (editar), UC-041 (remover).
export default class Atracao {
  constructor(row) {
    this.id = row.id;
    this.equipamentoId = row.equipamento_id;
    this.titulo = row.titulo;
    this.descricao = row.descricao;
    this.horariosVisitacao = row.horarios_visitacao;
    this.localizacao = row.localizacao;
    this.valorIngresso = row.valor_ingresso;
    this.acessibilidade = row.acessibilidade;
    this.adequacaoInfantil = row.adequacao_infantil;
    this.segurancaEntorno = row.seguranca_entorno;
    this.contato = row.contato;
    this.estado = row.estado;
  }

  // SEQ05: create → findOneById(equipamento) → getMissingData → updateVisibility.
  static create(equipamentoId, dados) {
    Atracao.validateRequired(dados);
    const valores = Atracao.colunas(dados);
    const nomes = ["equipamento_id", ...Object.keys(valores)];
    const { lastInsertRowid } = database.run(
      `INSERT INTO atracoes (${nomes.join(", ")}) VALUES (${nomes.map(() => "?").join(", ")})`,
      [equipamentoId, ...Object.values(valores)],
    );
    const atracao = Atracao.findOneById(Number(lastInsertRowid));
    atracao.updateVisibility();
    return atracao;
  }

  static findOneById(id) {
    const row = database.get("SELECT * FROM atracoes WHERE id = ?", [id]);
    return row ? new Atracao(row) : null;
  }

  static findAllByEquipamentoId(equipamentoId, { somentePublicadas = false } = {}) {
    const filtro = somentePublicadas ? " AND estado = 'PUBLICADO'" : "";
    return database
      .all(`SELECT * FROM atracoes WHERE equipamento_id = ?${filtro} ORDER BY id`, [equipamentoId])
      .map((row) => new Atracao(row));
  }

  // UC-040. Uma atração removida (INATIVO) ou arquivada não volta pela edição.
  static update(id, dados) {
    const atracao = Atracao.findOneById(id);
    if (!atracao) throw new NotFoundError({ message: "Atração não encontrada.", codigo: "E2" });
    if (atracao.estado === EnumEstadoPublicacao.INATIVO || atracao.estado === EnumEstadoPublicacao.ARQUIVADO) {
      throw new ConflictError({
        message: `A atração está ${atracao.estado.toLowerCase()} e não pode ser editada.`,
        codigo: "TRANSICAO_INVALIDA",
      });
    }
    Atracao.validateRequired({ ...atracao, ...dados });
    const valores = Atracao.colunas(dados, { somenteInformados: true });
    if (Object.keys(valores).length) {
      database.run(
        `UPDATE atracoes SET ${Object.keys(valores).map((c) => `${c} = ?`).join(", ")}, updated_at = ? WHERE id = ?`,
        [...Object.values(valores), new Date().toISOString(), id],
      );
    }
    const atualizada = Atracao.findOneById(id);
    atualizada.updateVisibility();
    return atualizada;
  }

  // UC-041: remoção lógica (RN-075). E2: inexistente ou já inativa.
  static inactivateById(id) {
    const atracao = Atracao.findOneById(id);
    if (!atracao) throw new NotFoundError({ message: "Atração não encontrada.", codigo: "E2" });
    if (atracao.estado === EnumEstadoPublicacao.INATIVO) {
      throw new ConflictError({ message: "A atração já está inativa.", codigo: "E2" });
    }
    atracao.salvarEstado(EnumEstadoPublicacao.INATIVO);
    return atracao;
  }

  static validateRequired(dados) {
    const campos = [];
    if (!String(dados.titulo ?? "").trim()) campos.push("titulo");
    if (!String(dados.descricao ?? "").trim()) campos.push("descricao");
    if (dados.valorIngresso != null && dados.valorIngresso !== "" && !(Number(dados.valorIngresso) >= 0)) {
      campos.push("valorIngresso");
    }
    if (campos.length) {
      throw new ValidationError({ message: `Corrija os campos: ${campos.join(", ")}.`, codigo: "E2", campos });
    }
  }

  static colunas(dados, { somenteInformados = false } = {}) {
    const valores = {};
    for (const [campo, coluna] of Object.entries(CAMPOS)) {
      if (somenteInformados && dados[campo] === undefined) continue;
      let valor = dados[campo];
      if (campo === "valorIngresso") valor = valor === "" || valor == null ? null : Number(valor);
      else valor = String(valor ?? "").trim();
      valores[coluna] = valor;
    }
    return valores;
  }

  // RN-068: dados mínimos da atração.
  getMissingData() {
    const faltando = [];
    if (!this.horariosVisitacao?.trim()) faltando.push("horários de visitação");
    if (!this.localizacao?.trim()) faltando.push("localização");
    if (!this.contato?.trim()) faltando.push("contato");
    if (!this.acessibilidade?.trim()) faltando.push("acessibilidade");
    return faltando;
  }

  getEquipamento() {
    return AbcLocal.findOneById(this.equipamentoId);
  }

  // PUBLICADO só com dados mínimos completos e equipamento ativo (RN-068, RN-071, RN-072).
  // INATIVO e ARQUIVADO são finais: não mudam por aqui.
  updateVisibility() {
    if (this.estado === EnumEstadoPublicacao.INATIVO || this.estado === EnumEstadoPublicacao.ARQUIVADO) {
      return this.estado;
    }
    const equipamentoAtivo = this.getEquipamento()?.isAtivo() ?? false;
    const novo =
      this.getMissingData().length === 0 && equipamentoAtivo
        ? EnumEstadoPublicacao.PUBLICADO
        : EnumEstadoPublicacao.PENDENTE;
    this.salvarEstado(novo);
    return this.estado;
  }

  // Motivos para não estar publicada (A1 do UC-039).
  getPendencias() {
    const pendencias = this.getMissingData();
    if (!(this.getEquipamento()?.isAtivo() ?? false)) pendencias.push("equipamento cultural ativo");
    return pendencias;
  }

  salvarEstado(estado) {
    if (estado === this.estado) return;
    database.run("UPDATE atracoes SET estado = ?, updated_at = ? WHERE id = ?", [estado, new Date().toISOString(), this.id]);
    this.estado = estado;
  }

  toJSON() {
    return {
      id: this.id,
      equipamento_id: this.equipamentoId,
      titulo: this.titulo,
      descricao: this.descricao,
      horarios_visitacao: this.horariosVisitacao,
      localizacao: this.localizacao,
      valor_ingresso: this.valorIngresso,
      acessibilidade: this.acessibilidade,
      adequacao_infantil: this.adequacaoInfantil,
      seguranca_entorno: this.segurancaEntorno,
      contato: this.contato,
      estado: this.estado,
    };
  }
}
