import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import { ValidationError } from "../../../../infra/errors.js";
import { AbcAdministrador, Sessao } from "../../../../models/index.js";

// UC-038 / SEQ03: AbcAdministrador.getAuthenticated → Sessao.create.
async function postHandler(request, response) {
  const { email, senha } = request.body ?? {};
  if (typeof email !== "string" || typeof senha !== "string" || !email.trim() || !senha) {
    throw new ValidationError({ message: "Informe e-mail e senha.", campos: ["email", "senha"] });
  }

  const administrador = await AbcAdministrador.getAuthenticated(email, senha);
  const sessao = Sessao.create(administrador.id);
  controller.setSessionCookie(sessao.token, response);

  // UC-038 A1: sem vínculo com local, a sessão é criada e a limitação é informada.
  const aviso = administrador.possuiVinculo()
    ? null
    : "Sua conta ainda não está vinculada a nenhum local. Você pode entrar, mas não consegue gerir conteúdos até o administrador da plataforma fazer o vínculo.";

  return response.status(201).json({ ...sessao.toJSON(), administrador, aviso });
}

// Logout: expira a sessão atual.
function deleteHandler(request, response) {
  const sessao = Sessao.expireById(request.context.sessao.id);
  controller.clearSessionCookie(response);
  return response.status(200).json(sessao);
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .post(postHandler)
  .delete(controller.requireAdministrador, deleteHandler)
  .handler(controller.errorHandlers);
