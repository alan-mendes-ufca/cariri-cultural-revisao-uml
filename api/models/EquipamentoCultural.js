import database from "../infra/database.js";
import { ConflictError, NotFoundError } from "../infra/errors.js";
import AbcLocal from "./AbcLocal.js";
import Atracao from "./Atracao.js";
import HorarioFuncionamento from "./HorarioFuncionamento.js";
import Imagem from "./Imagem.js";

const COLUNAS_COMUNS = {
  nome: "nome",
  descricao: "descricao",
  cidade: "cidade",
  endereco: "endereco",
  contato: "contato",
  acessibilidade: "acessibilidade",
  adequacaoInfantil: "adequacao_infantil",
  informacoesSeguranca: "informacoes_seguranca",
  regrasDoLocal: "regras_do_local",
  fonteDados: "fonte_dados",
  dataUltimaVerificacao: "data_ultima_verificacao",
  tipo: "tipo",
  servicosDisponiveis: "servicos_disponiveis",
};

export default class EquipamentoCultural extends AbcLocal {
  static TIPO = "EquipamentoCultural";

  constructor(row) {
    super(row);
    this.tipo = row.tipo;
    this.valorEntrada = row.valor_entrada;
    this.servicosDisponiveis = row.servicos_disponiveis;
  }

  // UC-034 / SEQ07: validateUniqueNome → create → publish (PUBLICADO ou PENDENTE).
  static create(dados) {
    AbcLocal.validateRequired(dados);
    EquipamentoCultural.validateUniqueNome(dados.nome, dados.cidade);
    const id = AbcLocal.insert(EquipamentoCultural.TIPO, dados, {
      tipo: dados.tipo ?? "",
      valor_entrada: dados.valorEntrada === "" || dados.valorEntrada == null ? null : Number(dados.valorEntrada),
      servicos_disponiveis: dados.servicosDisponiveis ?? "",
    });
    const equipamento = AbcLocal.findOneById(id);
    equipamento.publish();
    return equipamento;
  }

  // UC-035: edita os dados e reavalia a publicação (PENDENTE ⇄ PUBLICADO no ST03).
  static update(id, dados) {
    const equipamento = AbcLocal.findOneById(id);
    if (!(equipamento instanceof EquipamentoCultural)) {
      throw new NotFoundError({ message: "Equipamento cultural não encontrado." });
    }
    if (dados.nome !== undefined || dados.cidade !== undefined) {
      EquipamentoCultural.validateUniqueNome(dados.nome ?? equipamento.nome, dados.cidade ?? equipamento.cidade, id);
    }
    AbcLocal.validateRequired({
      nome: dados.nome ?? equipamento.nome,
      cidade: dados.cidade ?? equipamento.cidade,
      categoriaIds: dados.categoriaIds ?? equipamento.categorias.map((c) => c.id),
    });

    const sets = {};
    for (const [campo, coluna] of Object.entries(COLUNAS_COMUNS)) {
      if (dados[campo] !== undefined) sets[coluna] = dados[campo];
    }
    if (dados.palavrasChave !== undefined) sets.palavras_chave = JSON.stringify(dados.palavrasChave);
    if (dados.valorEntrada !== undefined) {
      sets.valor_entrada = dados.valorEntrada === "" || dados.valorEntrada == null ? null : Number(dados.valorEntrada);
    }

    database.transaction(() => {
      if (Object.keys(sets).length) {
        database.run(
          `UPDATE locais SET ${Object.keys(sets).map((c) => `${c} = ?`).join(", ")}, updated_at = ? WHERE id = ?`,
          [...Object.values(sets), new Date().toISOString(), id],
        );
      }
      if (dados.categoriaIds !== undefined) AbcLocal.saveCategorias(id, dados.categoriaIds);
      if (dados.horarios !== undefined) {
        database.run("DELETE FROM horarios_funcionamento WHERE local_id = ?", [id]);
        for (const h of dados.horarios) HorarioFuncionamento.createForLocal(id, h);
      }
      if (dados.imagens !== undefined) {
        database.run("DELETE FROM imagens WHERE local_id = ?", [id]);
        for (const imagem of dados.imagens) Imagem.create({ ...imagem, localId: id });
      }
    });

    const atualizado = AbcLocal.findOneById(id);
    // Um equipamento inativo continua inativo até ser reativado (ST03).
    if (atualizado.estado !== "INATIVO") atualizado.publish();
    return atualizado;
  }

  // A2 do UC-034 / RN-095: mesmo nome na mesma cidade é o mesmo equipamento.
  static validateUniqueNome(nome, cidade, ignorarId = null) {
    const row = database.get(
      `SELECT id FROM locais
       WHERE tipo_local = 'EquipamentoCultural' AND nome = ? COLLATE NOCASE AND cidade = ? COLLATE NOCASE AND id <> ?`,
      [nome?.trim(), cidade?.trim(), ignorarId ?? -1],
    );
    if (row) {
      throw new ConflictError({
        message: `Já existe um equipamento cultural "${nome}" em ${cidade}.`,
        action: `Edite o cadastro existente (UC-035), id ${row.id}.`,
        codigo: "A2",
        regra: "RN-095",
      });
    }
  }

  findAllAtracoes() {
    return Atracao.findAllByEquipamentoId(this.id);
  }

  // RN-068: dados mínimos do tipo.
  getMissingData() {
    const faltando = super.getMissingData();
    if (!this.tipo?.trim()) faltando.push("tipo de equipamento");
    return faltando;
  }

  // RN-071 / RN-072: ao mudar o estado do equipamento, as atrações acompanham.
  aoMudarEstado() {
    super.aoMudarEstado();
    for (const atracao of this.findAllAtracoes()) atracao.updateVisibility();
  }

  toPerfil(agora = new Date()) {
    return {
      ...super.toPerfil(agora),
      tipo: this.tipo,
      valor_entrada: this.valorEntrada,
      servicos_disponiveis: this.servicosDisponiveis,
      atracoes: Atracao.findAllByEquipamentoId(this.id, { somentePublicadas: true }),
    };
  }
}

AbcLocal.registrarTipo(EquipamentoCultural.TIPO, EquipamentoCultural);
