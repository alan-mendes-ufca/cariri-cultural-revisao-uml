import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import { ValidationError } from "../../../../infra/errors.js";
import { RegistroAuditoria } from "../../../../models/index.js";

// Histórico de um recurso (RN-075, RN-076).
//   GET /api/v1/auditoria?recurso=Oferta&id=3
function getHandler(request, response) {
  const recurso = request.query.recurso;
  if (typeof recurso !== "string" || !recurso) {
    throw new ValidationError({ message: 'Informe "recurso" (ex.: Oferta).', campos: ["recurso"] });
  }
  const id = controller.parseId(request.query.id);
  return response.status(200).json(RegistroAuditoria.findAllByRecurso(recurso, id));
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .get(controller.requireAdministrador, getHandler)
  .handler(controller.errorHandlers);
