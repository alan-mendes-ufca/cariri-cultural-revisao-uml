import AbcAdministrador from "./AbcAdministrador.js";

// Gerencia o catálogo: cadastra e edita equipamentos culturais (UC-034, UC-035)
// e cadastra estabelecimentos gastronômicos (UC-043). Não tem a associação
// "administra" porque pode atuar sobre qualquer local.
const ACOES = new Set([
  "create:equipamento",
  "update:equipamento",
  "inactivate:local",
  "reactivate:local",
  "create:estabelecimento",
  "read:locais:todos",
]);

export default class AdministradorPlataforma extends AbcAdministrador {
  static TIPO = "AdministradorPlataforma";

  // eslint-disable-next-line no-unused-vars
  can(acao, recurso = null) {
    return ACOES.has(acao);
  }
}

AbcAdministrador.registrarTipo(AdministradorPlataforma.TIPO, AdministradorPlataforma);
