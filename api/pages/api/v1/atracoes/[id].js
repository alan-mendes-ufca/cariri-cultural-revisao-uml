import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import { NotFoundError } from "../../../../infra/errors.js";
import { Atracao, EnumTipoAcao, RegistroAuditoria } from "../../../../models/index.js";

function carregar(request) {
  const atracao = Atracao.findOneById(controller.parseId(request.query.id));
  if (!atracao) throw new NotFoundError({ message: "Atração não encontrada.", codigo: "E2" });
  return atracao;
}

// UC-040: editar atração. Guarda o conteúdo anterior (RN-075).
function patchHandler(request, response) {
  const administrador = request.context.administrador;
  const atracao = carregar(request);
  administrador.assertCan("update:atracao", atracao, { codigo: "E1", regra: "RN-066" });

  const conteudoAnterior = atracao.toJSON();
  const atualizada = Atracao.update(atracao.id, request.body ?? {});
  RegistroAuditoria.create(administrador.id, EnumTipoAcao.EDICAO, "Atracao", atracao.id, conteudoAnterior);

  return response.status(200).json({ ...atualizada.toJSON(), pendencias: atualizada.getPendencias() });
}

// UC-041: remover atração (remoção lógica → INATIVO).
function deleteHandler(request, response) {
  const administrador = request.context.administrador;
  const atracao = carregar(request);
  administrador.assertCan("delete:atracao", atracao, { codigo: "E1", regra: "RN-066" });

  const conteudoAnterior = atracao.toJSON();
  const removida = Atracao.inactivateById(atracao.id);
  RegistroAuditoria.create(administrador.id, EnumTipoAcao.REMOCAO, "Atracao", atracao.id, conteudoAnterior);

  return response.status(200).json(removida);
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .patch(controller.requireAdministrador, patchHandler)
  .delete(controller.requireAdministrador, deleteHandler)
  .handler(controller.errorHandlers);
