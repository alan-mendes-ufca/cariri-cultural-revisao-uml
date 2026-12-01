import database from "../infra/database.js";
import AbcAdministrador from "./AbcAdministrador.js";
import AbcLocal from "./AbcLocal.js";

// Administra um ou mais estabelecimentos gastronômicos (associação "administra" 0..1--0..*).
// Gerencia as ofertas desses estabelecimentos (UC-044, UC-045, UC-046).
export default class AdministradorEstabelecimento extends AbcAdministrador {
  static TIPO = "AdministradorEstabelecimento";

  findAllEstabelecimentos() {
    return database
      .all("SELECT * FROM locais WHERE administrador_id = ? AND tipo_local = 'EstabelecimentoGastronomico' ORDER BY nome", [
        this.id,
      ])
      .map(AbcLocal.fromRow);
  }

  // RN-066: só atua sobre os próprios estabelecimentos e as ofertas deles.
  // recurso: o EstabelecimentoGastronomico (create) ou a Oferta (update/delete).
  can(acao, recurso = null) {
    if (!recurso) return false;
    const ids = new Set(this.findAllEstabelecimentos().map((e) => e.id));
    if (acao === "create:oferta" || acao === "read:ofertas") return ids.has(recurso.id);
    if (acao === "update:oferta" || acao === "delete:oferta") return ids.has(recurso.estabelecimentoId);
    // UC-090: eventos sediados nos próprios locais. recurso: a sede (create/read) ou o Evento.
    if (acao === "create:evento" || acao === "read:eventos") return ids.has(recurso.id);
    if (["publish:evento", "inactivate:evento", "reactivate:evento"].includes(acao)) return ids.has(recurso.localSedeId);
    return false;
  }

  // UC-038 A1: a conta pode existir sem vínculo (0..*); entra, mas sem ações de gestão.
  possuiVinculo() {
    return this.findAllEstabelecimentos().length > 0;
  }
}

AbcAdministrador.registrarTipo(AdministradorEstabelecimento.TIPO, AdministradorEstabelecimento);
