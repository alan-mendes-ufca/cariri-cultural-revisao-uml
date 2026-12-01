import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import { EnumTipoAcao, EquipamentoCultural, RegistroAuditoria } from "../../../../models/index.js";
import { lerDadosLocal } from "../../../../models/lerDadosLocal.js";

// UC-034 / SEQ07: cadastrar equipamento cultural (administrador da plataforma).
function postHandler(request, response) {
  const administrador = request.context.administrador;
  administrador.assertCan("create:equipamento", null, { codigo: "E1", regra: "RN-023" });

  const equipamento = EquipamentoCultural.create(lerDadosLocal(request.body));
  RegistroAuditoria.create(administrador.id, EnumTipoAcao.CRIACAO, "EquipamentoCultural", equipamento.id);

  return response.status(201).json(equipamento.toAdmin());
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .post(controller.requireAdministrador, postHandler)
  .handler(controller.errorHandlers);
