import database from "../infra/database.js";
import { ConflictError, InternalServerError, ValidationError } from "../infra/errors.js";
import Categoria from "./Categoria.js";
import HorarioFuncionamento from "./HorarioFuncionamento.js";
import Imagem from "./Imagem.js";
import { EnumEstadoPublicacao } from "./enums.js";

export const LIMITE_TERMO = 60;
export const LIMITE_CATEGORIAS = 5;
export const MINIMO_FOTOS_REAIS = 3; // RN-014
export const DIAS_VALIDADE_VERIFICACAO = 180; // RN-081: acima disso, alerta de procedência

// Subclasses concretas registradas por tipo_local (ver o fim de cada arquivo de subclasse).
const tipos = {};

// Classe abstrata do CLS01 (AbcLocal). Concentra os dados que a busca, os
// filtros e o perfil usam (UC-004, UC-005, UC-006). Não é instanciável:
// todo local é EquipamentoCultural, EstabelecimentoGastronomico ou Evento.
export default class AbcLocal {
  constructor(row) {
    if (new.target === AbcLocal) {
      throw new InternalServerError({ cause: "AbcLocal é abstrata e não pode ser instanciada." });
    }
    this.id = row.id;
    this.nome = row.nome;
    this.descricao = row.descricao;
    this.cidade = row.cidade;
    this.endereco = row.endereco;
    this.palavrasChave = JSON.parse(row.palavras_chave || "[]");
    this.contato = row.contato;
    this.cnpj = row.cnpj;
    this.acessibilidade = row.acessibilidade;
    this.adequacaoInfantil = row.adequacao_infantil;
    this.informacoesSeguranca = row.informacoes_seguranca;
    this.regrasDoLocal = row.regras_do_local;
    this.fonteDados = row.fonte_dados;
    this.dataUltimaVerificacao = row.data_ultima_verificacao;
    this.estado = row.estado;
    this.administradorId = row.administrador_id;

    // Associações do CLS01
    this.categorias = row.id ? Categoria.findAllByLocalId(row.id) : []; // classificado em (1..*)
    this.horarios = row.id ? HorarioFuncionamento.findAllByLocalId(row.id) : []; // funciona em (composição)
    this.imagens = row.id ? Imagem.findAllByLocalId(row.id) : []; // exibe (composição)
  }

  static registrarTipo(nome, Classe) {
    tipos[nome] = Classe;
  }

  static fromRow(row) {
    const Classe = tipos[row.tipo_local];
    if (!Classe) throw new InternalServerError({ cause: `Tipo de local desconhecido: ${row.tipo_local}` });
    return new Classe(row);
  }

  // ---------- métodos de classe ----------

  static findOneById(id) {
    const row = database.get("SELECT * FROM locais WHERE id = ?", [id]);
    return row ? AbcLocal.fromRow(row) : null;
  }

  // UC-006 E1 (RN-068): só local publicado tem perfil público.
  static findOnePublishedById(id) {
    const row = database.get("SELECT * FROM locais WHERE id = ? AND estado = ?", [id, EnumEstadoPublicacao.PUBLICADO]);
    return row ? AbcLocal.fromRow(row) : null;
  }

  // UC-004 passo 3: pesquisa nome, palavras-chave, categoria ou cidade, sem diferenciar acentos.
  static findAllByTermo(termo) {
    const alvo = normalizar(termo);
    return AbcLocal.findAllPublished().filter((local) =>
      [local.nome, local.cidade, ...local.categorias.map((c) => c.nome), ...local.palavrasChave].some((campo) =>
        normalizar(campo).includes(alvo),
      ),
    );
  }

  // UC-005 passo 3: aplica os filtros de categoria sobre o catálogo publicado.
  // Um local entra se tiver ao menos uma das categorias pedidas.
  static findAllByCategorias(categorias) {
    const ids = new Set(categorias.map((c) => c.id));
    return AbcLocal.findAllPublished().filter((local) => local.categorias.some((c) => ids.has(c.id)));
  }

  static findAllPublished() {
    return database
      .all("SELECT * FROM locais WHERE estado = ? ORDER BY nome", [EnumEstadoPublicacao.PUBLICADO])
      .map(AbcLocal.fromRow);
  }

  // UC-069: formato, tamanho e cardinalidade dos parâmetros (E2).
  // A taxonomia (E1) é conferida antes, por Categoria.validateApproved.
  static validateSearchParams(termo, categorias) {
    const t = (termo ?? "").trim();
    const erro = (message) =>
      new ValidationError({
        message,
        action: "Corrija o parâmetro e envie a busca novamente.",
        codigo: "E2",
        regra: "UC-069",
      });

    if (!t && categorias.length === 0) throw erro("Informe um termo de busca ou selecione ao menos uma categoria.");
    if (t && t.length < 2) throw erro("O termo de busca precisa ter pelo menos 2 caracteres.");
    if (t.length > LIMITE_TERMO) throw erro(`O termo de busca aceita no máximo ${LIMITE_TERMO} caracteres.`);
    if (t && !/^[\p{L}\p{N}\s'-]+$/u.test(t)) {
      throw erro("Use apenas letras, números, espaços, hífen ou apóstrofo no termo de busca.");
    }
    if (categorias.length > LIMITE_CATEGORIAS) throw erro(`Selecione no máximo ${LIMITE_CATEGORIAS} categorias.`);
  }

  // Insere a parte comum (AbcLocal) e a parte da subclasse. Usado pelos create() das subclasses.
  static insert(tipoLocal, dados, colunasDaSubclasse = {}) {
    const comuns = {
      tipo_local: tipoLocal,
      nome: dados.nome,
      descricao: dados.descricao ?? "",
      cidade: dados.cidade,
      endereco: dados.endereco ?? "",
      palavras_chave: JSON.stringify(dados.palavrasChave ?? []),
      contato: dados.contato ?? "",
      cnpj: dados.cnpj || null,
      acessibilidade: dados.acessibilidade ?? "",
      adequacao_infantil: dados.adequacaoInfantil ?? "",
      informacoes_seguranca: dados.informacoesSeguranca ?? "",
      regras_do_local: dados.regrasDoLocal ?? "",
      fonte_dados: dados.fonteDados ?? "",
      data_ultima_verificacao: dados.dataUltimaVerificacao ?? null,
      administrador_id: dados.administradorId ?? null,
      ...colunasDaSubclasse,
    };
    const colunas = Object.keys(comuns);
    const { lastInsertRowid } = database.run(
      `INSERT INTO locais (${colunas.join(", ")}) VALUES (${colunas.map(() => "?").join(", ")})`,
      Object.values(comuns),
    );
    const id = Number(lastInsertRowid);
    AbcLocal.saveCategorias(id, dados.categoriaIds);
    for (const horario of dados.horarios ?? []) HorarioFuncionamento.createForLocal(id, horario);
    for (const imagem of dados.imagens ?? []) Imagem.create({ ...imagem, localId: id });
    return id;
  }

  // classificado em (1..*): substitui as categorias do local.
  static saveCategorias(localId, categoriaIds) {
    database.run("DELETE FROM locais_categorias WHERE local_id = ?", [localId]);
    for (const categoriaId of new Set(categoriaIds)) {
      database.run("INSERT INTO locais_categorias (local_id, categoria_id) VALUES (?, ?)", [localId, categoriaId]);
    }
  }

  // Campos obrigatórios para existir o cadastro (E2: dados inválidos). Diferente
  // dos dados mínimos de publicação, que só deixam o cadastro PENDENTE (A1).
  static validateRequired(dados) {
    const campos = [];
    if (!dados.nome?.trim()) campos.push("nome");
    if (!dados.cidade?.trim()) campos.push("cidade");
    // classificado em (1..*): ao menos uma categoria, e todas existentes.
    const ids = dados.categoriaIds ?? [];
    if (ids.length === 0 || ids.some((id) => !Categoria.findOneById(id))) campos.push("categorias");
    if (campos.length) {
      throw new ValidationError({
        message: `Preencha os campos obrigatórios: ${campos.join(", ")}.`,
        codigo: "E2",
        campos,
      });
    }
  }

  // ---------- métodos de instância ----------

  // RN-003, RN-014, RN-068: dados mínimos para publicar. Subclasses acrescentam os do seu tipo.
  // O contato não é obrigatório: muitos equipamentos públicos não divulgam telefone.
  getMissingData() {
    const faltando = [];
    if (!this.descricao?.trim()) faltando.push("descrição");
    if (!this.endereco?.trim()) faltando.push("endereço");
    if (this.palavrasChave.length === 0) faltando.push("palavras-chave");
    if (!this.fonteDados?.trim()) faltando.push("fonte dos dados");
    if (this.horarios.length === 0) faltando.push("horários de funcionamento");
    const fotos = this.imagens.filter((i) => i.fotoReal).length;
    if (fotos < MINIMO_FOTOS_REAIS) faltando.push(`fotos reais (${fotos} de ${MINIMO_FOTOS_REAIS})`);
    return faltando;
  }

  // Recalcula o estado depois de cadastrar, editar ou quando algo de que o local
  // depende muda (decisão inicial do ST03). Mesmo nome e mesmo papel em
  // AbcLocal, Atracao e Oferta: PUBLICADO com os dados mínimos completos,
  // PENDENTE sem eles. INATIVO e ARQUIVADO não mudam por aqui.
  updateVisibility() {
    if (this.estado === EnumEstadoPublicacao.INATIVO || this.estado === EnumEstadoPublicacao.ARQUIVADO) {
      return this.estado;
    }
    const novoEstado =
      this.getMissingData().length === 0 ? EnumEstadoPublicacao.PUBLICADO : EnumEstadoPublicacao.PENDENTE;
    this.salvarEstado(novoEstado);
    this.aoMudarEstado();
    return this.estado;
  }

  // Evento "publicar" do ST03, disparado pelo administrador. Diferente do
  // recálculo, recusa a transição inválida INATIVO → PUBLICADO.
  publish() {
    if (this.estado === EnumEstadoPublicacao.INATIVO) {
      throw new ConflictError({
        message: "Um local inativo não pode ser publicado sem antes ser reativado.",
        action: "Reative o cadastro; ele volta como pendente para nova verificação.",
        codigo: "TRANSICAO_INVALIDA",
        regra: "ST03",
      });
    }
    return this.updateVisibility();
  }

  // ST03 "desativar": oculta o local e os conteúdos vinculados (RN-071, RN-072).
  inactivate() {
    if (this.estado === EnumEstadoPublicacao.INATIVO) {
      throw new ConflictError({ message: "O local já está inativo.", codigo: "TRANSICAO_INVALIDA", regra: "ST03" });
    }
    this.salvarEstado(EnumEstadoPublicacao.INATIVO);
    this.aoMudarEstado();
    return this.estado;
  }

  // ST03 "reativar": volta como PENDENTE, exigindo nova verificação dos dados mínimos.
  reactivate() {
    if (this.estado !== EnumEstadoPublicacao.INATIVO) {
      throw new ConflictError({ message: "Só um local inativo pode ser reativado.", codigo: "TRANSICAO_INVALIDA", regra: "ST03" });
    }
    this.salvarEstado(EnumEstadoPublicacao.PENDENTE);
    this.aoMudarEstado();
    return this.estado;
  }

  isAtivo() {
    return this.estado === EnumEstadoPublicacao.PUBLICADO;
  }

  // Gancho para as subclasses atualizarem os conteúdos vinculados. Por padrão,
  // reavalia os eventos sediados (RN-071, RN-072; UC-009 E1). Subclasses que
  // redefinem chamam super.aoMudarEstado().
  aoMudarEstado() {
    for (const evento of tipos.Evento?.findAllByLocalId(this.id) ?? []) evento.updateVisibility();
  }

  // UC-009: agenda pública do local, com os eventos publicados que ele sedia.
  findAllEventosAgenda() {
    return tipos.Evento?.findAllPublishedByLocalId(this.id) ?? [];
  }

  salvarEstado(estado) {
    database.run("UPDATE locais SET estado = ?, updated_at = ? WHERE id = ?", [estado, new Date().toISOString(), this.id]);
    this.estado = estado;
  }

  // UC-006 A1: o horário excepcional do dia substitui o regular.
  isOpenAt(dataHora) {
    const excepcionais = this.horarios.filter((h) => h.excepcional && h.aplicaA(dataHora));
    const doDia = excepcionais.length > 0 ? excepcionais : this.horarios.filter((h) => !h.excepcional);
    return doDia.some((h) => h.covers(dataHora));
  }

  // UC-006 E2 / RN-081: sinaliza procedência ausente ou antiga, sem ocultar o dado.
  getAlertaProcedencia(agora = new Date()) {
    if (!this.fonteDados?.trim() || !this.dataUltimaVerificacao) {
      return "Fonte ou data de verificação não informada: confirme os dados antes de ir.";
    }
    const dias = (agora.getTime() - new Date(this.dataUltimaVerificacao).getTime()) / 86_400_000;
    if (dias > DIAS_VALIDADE_VERIFICACAO) {
      return `Dados verificados há mais de ${DIAS_VALIDADE_VERIFICACAO} dias: podem estar desatualizados.`;
    }
    return null;
  }

  // Saída resumida, usada nas listas de busca e filtro.
  toResumo() {
    return {
      id: this.id,
      tipo_local: this.constructor.TIPO, // nome fixo da subclasse (o minificador pode trocar .name)
      nome: this.nome,
      descricao: this.descricao,
      cidade: this.cidade,
      categorias: this.categorias.map((c) => c.nome),
      estado: this.estado,
      imagem: this.imagens[0]?.url ?? null,
    };
  }

  // Perfil consolidado (UC-006 passo 4). Subclasses acrescentam os dados do seu tipo.
  toPerfil(agora = new Date()) {
    return {
      ...this.toResumo(),
      descricao: this.descricao,
      endereco: this.endereco,
      palavras_chave: this.palavrasChave,
      contato: this.contato,
      cnpj: this.cnpj,
      acessibilidade: this.acessibilidade,
      adequacao_infantil: this.adequacaoInfantil,
      informacoes_seguranca: this.informacoesSeguranca,
      regras_do_local: this.regrasDoLocal,
      fonte_dados: this.fonteDados,
      data_ultima_verificacao: this.dataUltimaVerificacao,
      alerta_procedencia: this.getAlertaProcedencia(agora),
      aberto_agora: this.isOpenAt(agora),
      horarios: this.horarios,
      imagens: this.imagens,
      eventos: this.findAllEventosAgenda().map((evento) => evento.toResumo()), // UC-009
    };
  }

  // Visão do administrador: inclui o que falta para publicar.
  toAdmin() {
    return { ...this.toPerfil(), pendencias: this.getMissingData() };
  }
}

// Busca sem diferenciar maiúsculas, minúsculas e acentos.
export function normalizar(texto) {
  return String(texto)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}
