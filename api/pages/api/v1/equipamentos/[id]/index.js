import { createRouter } from "next-connect";
import controller from "../../../../../infra/controller.js";
import { NotFoundError } from "../../../../../infra/errors.js";
import { AbcLocal, EnumTipoAcao, EquipamentoCultural, RegistroAuditoria } from "../../../../../models/index.js";
import { lerDadosLocal } from "../../../../../models/lerDadosLocal.js";

// UC-035: editar equipamento cultural. Guarda o conteúdo anterior (RN-075).
function patchHandler(request, response) {
  const administrador = request.context.administrador;
  administrador.assertCan("update:equipamento", null, { codigo: "E1", regra: "RN-023" });

  const id = controller.parseId(request.query.id);
  const anterior = AbcLocal.findOneById(id);
  if (!(anterior instanceof EquipamentoCultural)) {
    throw new NotFoundError({ message: "Equipamento cultural não encontrado." });
  }
  const conteudoAnterior = anterior.toAdmin();

  const equipamento = EquipamentoCultural.update(id, lerDadosLocal(request.body));
  RegistroAuditoria.create(administrador.id, EnumTipoAcao.EDICAO, "EquipamentoCultural", id, conteudoAnterior);

  return response.status(200).json(equipamento.toAdmin());
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .patch(controller.requireAdministrador, patchHandler)
  .handler(controller.errorHandlers);
