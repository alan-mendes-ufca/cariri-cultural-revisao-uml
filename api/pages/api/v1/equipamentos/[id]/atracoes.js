import { createRouter } from "next-connect";
import controller from "../../../../../infra/controller.js";
import { NotFoundError } from "../../../../../infra/errors.js";
import { AbcLocal, Atracao, EnumTipoAcao, EquipamentoCultural, RegistroAuditoria } from "../../../../../models/index.js";

function carregarEquipamento(request) {
  const equipamento = AbcLocal.findOneById(controller.parseId(request.query.id));
  if (!(equipamento instanceof EquipamentoCultural)) {
    throw new NotFoundError({ message: "Equipamento cultural não encontrado." });
  }
  return equipamento;
}

// Lista todas as atrações do equipamento, com pendências (visão do administrador).
function getHandler(request, response) {
  const equipamento = carregarEquipamento(request);
  request.context.administrador.assertCan("read:atracoes", equipamento);
  const atracoes = equipamento.findAllAtracoes().map((a) => ({ ...a.toJSON(), pendencias: a.getPendencias() }));
  return response.status(200).json(atracoes);
}

// UC-039 / SEQ05:
//   Sessao.findOneValidByToken (controller) → AdministradorEquipamento.can("create:atracao", equipamento)
//   → Atracao.create(equipamentoId, dados) → RegistroAuditoria.create(CRIACAO)
function postHandler(request, response) {
  const administrador = request.context.administrador;
  const equipamento = carregarEquipamento(request);
  administrador.assertCan("create:atracao", equipamento, { codigo: "E1", regra: "RN-066" });

  const atracao = Atracao.create(equipamento.id, request.body ?? {});
  RegistroAuditoria.create(administrador.id, EnumTipoAcao.CRIACAO, "Atracao", atracao.id);

  return response.status(201).json({ ...atracao.toJSON(), pendencias: atracao.getPendencias() });
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .get(controller.requireAdministrador, getHandler)
  .post(controller.requireAdministrador, postHandler)
  .handler(controller.errorHandlers);
