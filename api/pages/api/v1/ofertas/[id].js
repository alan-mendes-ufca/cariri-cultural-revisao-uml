import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import { NotFoundError } from "../../../../infra/errors.js";
import { EnumTipoAcao, Oferta, RegistroAuditoria } from "../../../../models/index.js";

function carregar(request) {
  Oferta.expireOverdue(new Date()); // RN-073 antes de decidir a transição
  const oferta = Oferta.findOneById(controller.parseId(request.query.id));
  if (!oferta) throw new NotFoundError({ message: "Oferta não encontrada.", codigo: "E2" });
  return oferta;
}

// UC-045 / SEQ04: findOneById → can(update:oferta) → update → updateVisibility → auditoria(EDICAO, conteudoAnterior).
function patchHandler(request, response) {
  const administrador = request.context.administrador;
  const oferta = carregar(request);
  administrador.assertCan("update:oferta", oferta, { codigo: "E1", regra: "RN-066" });

  const conteudoAnterior = oferta.toJSON();
  const atualizada = Oferta.update(oferta.id, request.body ?? {});
  RegistroAuditoria.create(administrador.id, EnumTipoAcao.EDICAO, "Oferta", oferta.id, conteudoAnterior);

  return response.status(200).json({ ...atualizada.toJSON(), pendencias: atualizada.getPendencias() });
}

// UC-046: remover oferta (remoção lógica → INATIVO).
function deleteHandler(request, response) {
  const administrador = request.context.administrador;
  const oferta = carregar(request);
  administrador.assertCan("delete:oferta", oferta, { codigo: "E1", regra: "RN-066" });

  const conteudoAnterior = oferta.toJSON();
  const removida = Oferta.inactivateById(oferta.id);
  RegistroAuditoria.create(administrador.id, EnumTipoAcao.REMOCAO, "Oferta", oferta.id, conteudoAnterior);

  return response.status(200).json(removida);
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .patch(controller.requireAdministrador, patchHandler)
  .delete(controller.requireAdministrador, deleteHandler)
  .handler(controller.errorHandlers);
