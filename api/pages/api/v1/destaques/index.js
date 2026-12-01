import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import { AbcLocal, Evento } from "../../../../models/index.js";

// Vitrine da tela inicial (seção "Em destaque" do protótipo de IHC): locais publicados.
// Não passa pelo UC-069 porque não recebe parâmetros do visitante.
function getHandler(request, response) {
  Evento.expireFinished(new Date());
  const locais = AbcLocal.findAllPublished().slice(0, 8);
  return response.status(200).json(locais.map((local) => local.toResumo()));
}

export default createRouter().use(controller.cors).get(getHandler).handler(controller.errorHandlers);
