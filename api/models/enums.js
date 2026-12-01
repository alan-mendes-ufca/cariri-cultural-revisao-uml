// Enumerações do CLS01.

export const EnumEstadoPublicacao = Object.freeze({
  PENDENTE: "PENDENTE",
  PUBLICADO: "PUBLICADO",
  INATIVO: "INATIVO",
  ARQUIVADO: "ARQUIVADO",
});

export const EnumTipoAcao = Object.freeze({
  CRIACAO: "CRIACAO",
  EDICAO: "EDICAO",
  REMOCAO: "REMOCAO",
  ASSOCIACAO: "ASSOCIACAO",
});

export const EnumFormatoAtendimento = Object.freeze({
  MESA_COM_GARCOM: "MESA_COM_GARCOM",
  SELF_SERVICE: "SELF_SERVICE",
  RODIZIO: "RODIZIO",
  BALCAO: "BALCAO",
  FILA: "FILA",
  OUTRO: "OUTRO",
});
