import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import {
  AbcLocal,
  AdministradorEquipamento,
  AdministradorEstabelecimento,
  AdministradorPlataforma,
  Oferta,
} from "../../../../models/index.js";
import database from "../../../../infra/database.js";

// Painel do administrador logado: perfil e locais no seu escopo (RN-066, RN-067).
function getHandler(request, response) {
  const administrador = request.context.administrador;
  Oferta.expireOverdue(new Date());

  let locais = [];
  if (administrador instanceof AdministradorEquipamento) {
    const equipamento = administrador.getEquipamento();
    locais = equipamento ? [equipamento] : [];
  } else if (administrador instanceof AdministradorEstabelecimento) {
    locais = administrador.findAllEstabelecimentos();
  } else if (administrador instanceof AdministradorPlataforma) {
    locais = database.all("SELECT * FROM locais WHERE tipo_local <> 'Evento' ORDER BY nome").map(AbcLocal.fromRow);
  }

  return response.status(200).json({
    administrador,
    locais: locais.map((local) => local.toAdmin()),
  });
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .get(controller.requireAdministrador, getHandler)
  .handler(controller.errorHandlers);
