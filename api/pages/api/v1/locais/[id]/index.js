import { createRouter } from "next-connect";
import controller from "../../../../../infra/controller.js";
import { NotFoundError } from "../../../../../infra/errors.js";
import { AbcLocal, Oferta } from "../../../../../models/index.js";

// UC-006 / SEQ08: consultar perfil do local. Público (RN-022).
function getHandler(request, response) {
  const id = controller.parseId(request.query.id);
  Oferta.expireOverdue(new Date());

  const local = AbcLocal.findOnePublishedById(id);
  if (!local) {
    // E1 (RN-068): não publicado ou inexistente → perfil indisponível.
    throw new NotFoundError({
      message: "Perfil indisponível: o local não existe ou ainda não atende aos dados mínimos de publicação.",
      action: "Volte à busca e escolha outro local.",
      codigo: "E1",
      regra: "RN-068",
    });
  }
  return response.status(200).json(local.toPerfil(new Date()));
}

export default createRouter().use(controller.cors).use(controller.expireEventos).get(getHandler).handler(controller.errorHandlers);
