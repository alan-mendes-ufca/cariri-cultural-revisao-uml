import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import { EnumTipoAcao, EstabelecimentoGastronomico, RegistroAuditoria } from "../../../../models/index.js";
import { lerDadosLocal } from "../../../../models/lerDadosLocal.js";

// UC-043: cadastrar estabelecimento gastronômico (administrador da plataforma).
function postHandler(request, response) {
  const administrador = request.context.administrador;
  administrador.assertCan("create:estabelecimento", null, { codigo: "E1", regra: "RN-023" });

  const estabelecimento = EstabelecimentoGastronomico.create(lerDadosLocal(request.body));
  RegistroAuditoria.create(administrador.id, EnumTipoAcao.CRIACAO, "EstabelecimentoGastronomico", estabelecimento.id);

  return response.status(201).json(estabelecimento.toAdmin());
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .post(controller.requireAdministrador, postHandler)
  .handler(controller.errorHandlers);
