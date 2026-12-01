import { createRouter } from "next-connect";
import controller from "../../../../../infra/controller.js";
import { NotFoundError, ValidationError } from "../../../../../infra/errors.js";
import { AbcLocal, EnumTipoAcao, Evento, RegistroAuditoria } from "../../../../../models/index.js";

// ST03 (locais) e ST04 (eventos): ações "publicar", "desativar" e "reativar".
// Para um Evento, "desativar" é cancelar, e o administrador da sede também pode agir (UC-090).
//   POST /api/v1/locais/:id/estado  { "acao": "desativar" }
const ACOES = {
  publicar: { metodo: "publish", permissao: "update:equipamento", permissaoEvento: "publish:evento" },
  desativar: { metodo: "inactivate", permissao: "inactivate:local", permissaoEvento: "inactivate:evento" },
  reativar: { metodo: "reactivate", permissao: "reactivate:local", permissaoEvento: "reactivate:evento" },
};

function postHandler(request, response) {
  const administrador = request.context.administrador;
  const acao = ACOES[request.body?.acao];
  if (!acao) {
    throw new ValidationError({ message: `Ação inválida. Use: ${Object.keys(ACOES).join(", ")}.`, campos: ["acao"] });
  }
  const id = controller.parseId(request.query.id);
  const local = AbcLocal.findOneById(id);
  if (!local) throw new NotFoundError({ message: "Local não encontrado." });

  if (local instanceof Evento) {
    administrador.assertCan(acao.permissaoEvento, local, { codigo: "E1", regra: "RN-066" });
  } else {
    administrador.assertCan(acao.permissao, null, { codigo: "E1", regra: "RN-023" });
  }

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
