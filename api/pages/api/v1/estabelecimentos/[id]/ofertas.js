import { createRouter } from "next-connect";
import controller from "../../../../../infra/controller.js";
import { NotFoundError } from "../../../../../infra/errors.js";
import {
  AbcLocal,
  EnumTipoAcao,
  EstabelecimentoGastronomico,
  Oferta,
  RegistroAuditoria,
} from "../../../../../models/index.js";

function carregarEstabelecimento(request) {
  const estabelecimento = AbcLocal.findOneById(controller.parseId(request.query.id));
  if (!(estabelecimento instanceof EstabelecimentoGastronomico)) {
    throw new NotFoundError({ message: "Estabelecimento gastronômico não encontrado." });
  }
  return estabelecimento;
}

// Todas as ofertas do estabelecimento, em qualquer estado (visão do administrador).
function getHandler(request, response) {
  const estabelecimento = carregarEstabelecimento(request);
  request.context.administrador.assertCan("read:ofertas", estabelecimento);
  Oferta.expireOverdue(new Date());
  const ofertas = Oferta.findAllByEstabelecimentoId(estabelecimento.id).map((o) => ({
    ...o.toJSON(),
    pendencias: o.estado === "PENDENTE" ? o.getPendencias() : [],
  }));
  return response.status(200).json(ofertas);
}

// UC-044 / SEQ06:
//   AdministradorEstabelecimento.can("create:oferta", estabelecimento) → Oferta.create
//   → getMissingData + updateVisibility → RegistroAuditoria.create(CRIACAO)
function postHandler(request, response) {
  const administrador = request.context.administrador;
  const estabelecimento = carregarEstabelecimento(request);
  administrador.assertCan("create:oferta", estabelecimento, { codigo: "E1", regra: "RN-066" });

  const oferta = Oferta.create(estabelecimento.id, request.body ?? {});
  RegistroAuditoria.create(administrador.id, EnumTipoAcao.CRIACAO, "Oferta", oferta.id);

  return response.status(201).json({ ...oferta.toJSON(), pendencias: oferta.getPendencias() });
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .get(controller.requireAdministrador, getHandler)
  .post(controller.requireAdministrador, postHandler)
  .handler(controller.errorHandlers);
