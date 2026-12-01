import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import { NotFoundError } from "../../../../infra/errors.js";
import { AbcLocal, EnumTipoAcao, Evento, RegistroAuditoria } from "../../../../models/index.js";
import { lerDadosLocal } from "../../../../models/lerDadosLocal.js";

// Sede informada na query ou no corpo. Ausente = evento sem sede (ex.: praça).
function carregarSede(localSedeId) {
  if (!localSedeId) return null;
  const sede = AbcLocal.findOneById(controller.parseId(localSedeId, "localSedeId"));
  if (!sede) throw new NotFoundError({ message: "Local sede não encontrado.", campos: ["localSedeId"] });
  return sede;
}

// Eventos em qualquer estado (visão do administrador).
//   GET /api/v1/eventos?localSedeId=6  → eventos sediados no local (admin do local ou plataforma)
//   GET /api/v1/eventos                → todos os eventos (só plataforma)
function getHandler(request, response) {
  const administrador = request.context.administrador;
  const sede = carregarSede(request.query.localSedeId);
  administrador.assertCan("read:eventos", sede);
  const eventos = sede ? Evento.findAllByLocalId(sede.id) : Evento.findAll();
  return response.status(200).json(eventos.map((evento) => evento.toAdmin()));
}

// UC-090: cadastrar evento.
//   AbcAdministrador.can("create:evento", sede) → Evento.create (validatePeriodo,
//   validateSede, publish) → RegistroAuditoria.create(CRIACAO)
function postHandler(request, response) {
  const administrador = request.context.administrador;
  const dados = lerDadosLocal(request.body);
  const sede = carregarSede(dados.localSedeId);
  administrador.assertCan("create:evento", sede, { codigo: "E1", regra: "RN-066" });

  const evento = Evento.create(dados);
  RegistroAuditoria.create(administrador.id, EnumTipoAcao.CRIACAO, Evento.TIPO, evento.id);

  return response.status(201).json(evento.toAdmin());
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .use(controller.expireEventos)
  .get(controller.requireAdministrador, getHandler)
  .post(controller.requireAdministrador, postHandler)
  .handler(controller.errorHandlers);
