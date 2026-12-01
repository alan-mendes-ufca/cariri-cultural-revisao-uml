import database from "../infra/database.js";
import { ConflictError } from "../infra/errors.js";
import AbcLocal, { MINIMO_FOTOS_REAIS } from "./AbcLocal.js";
import Oferta from "./Oferta.js";
import { EnumEstadoPublicacao, EnumFormatoAtendimento } from "./enums.js";
import { ValidationError } from "../infra/errors.js";

export default class EstabelecimentoGastronomico extends AbcLocal {
  static TIPO = "EstabelecimentoGastronomico";

  constructor(row) {
    super(row);
    this.cardapio = row.cardapio;
    this.faixaPrecos = row.faixa_precos;
    this.couvertArtistico = row.couvert_artistico;
    this.formatoAtendimento = row.formato_atendimento;
  }

  // UC-043: valida duplicidade (A2 / RN-095), registra e publica ou deixa pendente (A1).
  static create(dados) {
    AbcLocal.validateRequired(dados);
    if (dados.formatoAtendimento && !EnumFormatoAtendimento[dados.formatoAtendimento]) {
      throw new ValidationError({
        message: `Formato de atendimento inválido. Use: ${Object.keys(EnumFormatoAtendimento).join(", ")}.`,
        codigo: "E2",
        campos: ["formatoAtendimento"],
      });
    }
    if (dados.cnpj) EstabelecimentoGastronomico.validateUniqueCnpj(dados.cnpj);
    const id = AbcLocal.insert(EstabelecimentoGastronomico.TIPO, dados, {
      cardapio: dados.cardapio ?? "",
      faixa_precos: dados.faixaPrecos ?? "",
      couvert_artistico:
        dados.couvertArtistico === "" || dados.couvertArtistico == null ? null : Number(dados.couvertArtistico),
      formato_atendimento: dados.formatoAtendimento || null,
    });
    const estabelecimento = AbcLocal.findOneById(id);
    estabelecimento.updateVisibility();
    return estabelecimento;
  }

  // A2 do UC-043 / RN-095: o mesmo CNPJ não pode ter dois cadastros.
  static validateUniqueCnpj(cnpj) {
    const row = database.get("SELECT id, nome FROM locais WHERE cnpj = ?", [cnpj]);
    if (row) {
      throw new ConflictError({
        message: `O CNPJ informado já pertence a "${row.nome}".`,
        action: `Confira o cadastro existente, id ${row.id}; nenhum novo registro foi criado.`,
        codigo: "A2",
        regra: "RN-095",
      });
    }
  }

  // Ofertas visíveis ao público: publicadas e dentro da validade.
  findAllOfertasVigentes(data = new Date()) {
    return Oferta.findAllByEstabelecimentoId(this.id).filter(
      (oferta) => oferta.estado === EnumEstadoPublicacao.PUBLICADO && oferta.isValidAt(data),
    );
  }

  // Diferença em relação à RN-014: para estabelecimentos aceitamos fotos
  // ilustrativas (foto_real = false), porque não há fotos livres dos
  // restaurantes. Registrada no README e nas atas.
  getMissingData() {
    const faltando = super.getMissingData().filter((item) => !item.startsWith("fotos reais"));
    if (this.imagens.length < MINIMO_FOTOS_REAIS) faltando.push(`fotos (${this.imagens.length} de ${MINIMO_FOTOS_REAIS})`);
    if (!this.cardapio?.trim()) faltando.push("cardápio");
    if (!this.faixaPrecos?.trim()) faltando.push("faixa de preços");
    if (!this.formatoAtendimento) faltando.push("formato de atendimento");
    return faltando;
  }

  // RN-071 / RN-072: estabelecimento inativo tira as ofertas da exibição.
  aoMudarEstado() {
    super.aoMudarEstado();
    for (const oferta of Oferta.findAllByEstabelecimentoId(this.id)) oferta.updateVisibility();
  }

  toPerfil(agora = new Date()) {
    return {
      ...super.toPerfil(agora),
      cardapio: this.cardapio,
      faixa_precos: this.faixaPrecos,
      couvert_artistico: this.couvertArtistico,
      formato_atendimento: this.formatoAtendimento,
      ofertas: this.findAllOfertasVigentes(agora),
    };
  }
}

AbcLocal.registrarTipo(EstabelecimentoGastronomico.TIPO, EstabelecimentoGastronomico);
