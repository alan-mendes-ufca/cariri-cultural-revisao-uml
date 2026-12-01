import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import { Categoria } from "../../../../models/index.js";

// Valores aprovados para o filtro (RN-004).
function getHandler(request, response) {
  return response.status(200).json(Categoria.findAllApproved());
}

export default createRouter().use(controller.cors).get(getHandler).handler(controller.errorHandlers);
