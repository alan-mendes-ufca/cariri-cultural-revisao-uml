import { createRouter } from "next-connect";
import controller from "../../../../../infra/controller.js";
import { NotFoundError, ValidationError } from "../../../../../infra/errors.js";
import { AbcLocal, EnumTipoAcao, RegistroAuditoria } from "../../../../../models/index.js";

// ST03: eventos "publicar", "desativar" e "reativar" de um local.
//   POST /api/v1/locais/:id/estado  { "acao": "desativar" }
const ACOES = {
  publicar: { metodo: "publish", permissao: "update:equipamento" },
  desativar: { metodo: "inactivate", permissao: "inactivate:local" },
  reativar: { metodo: "reactivate", permissao: "reactivate:local" },
};

function postHandler(request, response) {
  const administrador = request.context.administrador;
  const acao = ACOES[request.body?.acao];
  if (!acao) {
    throw new ValidationError({ message: `Ação inválida. Use: ${Object.keys(ACOES).join(", ")}.`, campos: ["acao"] });
  }
  administrador.assertCan(acao.permissao, null, { codigo: "E1", regra: "RN-023" });

  const id = controller.parseId(request.query.id);
  const local = AbcLocal.findOneById(id);
  if (!local) throw new NotFoundError({ message: "Local não encontrado." });

  const estadoAnterior = local.estado;
  local[acao.metodo](); // lança ConflictError nas transições inválidas do ST03
  RegistroAuditoria.create(administrador.id, EnumTipoAcao.EDICAO, local.constructor.TIPO, id, { estado: estadoAnterior });

  return response.status(200).json(local.toAdmin());
}

export default createRouter()
  .use(controller.cors)
  .use(controller.injectAnonymousOrAdministrador)
  .post(controller.requireAdministrador, postHandler)
  .handler(controller.errorHandlers);
