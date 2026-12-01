import database from "../infra/database.js";
import AbcAdministrador from "./AbcAdministrador.js";
import AbcLocal from "./AbcLocal.js";

// Administra zero ou mais equipamentos culturais (associação "administra" 0..1--0..*).
// Gerencia as atrações desses equipamentos (UC-039, UC-040, UC-041).
export default class AdministradorEquipamento extends AbcAdministrador {
  static TIPO = "AdministradorEquipamento";

  findAllEquipamentos() {
    return database
      .all("SELECT * FROM locais WHERE administrador_id = ? AND tipo_local = 'EquipamentoCultural' ORDER BY nome", [
        this.id,
      ])
      .map(AbcLocal.fromRow);
  }

  // RN-066: só atua sobre os equipamentos que administra e as atrações deles.
  // recurso: o EquipamentoCultural (create) ou a Atracao (update/delete).
  can(acao, recurso = null) {
    if (!recurso) return false;
    const ids = new Set(this.findAllEquipamentos().map((e) => e.id));
    if (acao === "create:atracao" || acao === "read:atracoes") return ids.has(recurso.id);
    if (acao === "update:atracao" || acao === "delete:atracao") return ids.has(recurso.equipamentoId);
    // UC-090: eventos sediados nos próprios locais. recurso: a sede (create/read) ou o Evento.
    if (acao === "create:evento" || acao === "read:eventos") return ids.has(recurso.id);
    if (["publish:evento", "inactivate:evento", "reactivate:evento"].includes(acao)) return ids.has(recurso.localSedeId);
    return false;
  }

  // UC-038 A1: a conta pode existir sem vínculo (0..*); entra, mas sem ações de gestão.
  possuiVinculo() {
    return this.findAllEquipamentos().length > 0;
  }
}

AbcAdministrador.registrarTipo(AdministradorEquipamento.TIPO, AdministradorEquipamento);
