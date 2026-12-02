import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import { Evento } from "../../../../models/index.js";

// UC-009: agenda pública de todos os eventos publicados, por data de início.
// Acesso público (RN-022). Eventos encerrados são arquivados antes (RN-084) e não aparecem.
//   GET /api/v1/agenda
function getHandler(request, response) {
  const eventos = Evento.findAllAgenda();
  return response.status(200).json(eventos.map((evento) => evento.toResumo()));
}

export default createRouter()
  .use(controller.cors)
  .use(controller.expireEventos)
  .get(getHandler)
  .handler(controller.errorHandlers);
