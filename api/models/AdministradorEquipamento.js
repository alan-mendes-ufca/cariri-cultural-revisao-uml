import database from "../infra/database.js";
import AbcAdministrador from "./AbcAdministrador.js";
import AbcLocal from "./AbcLocal.js";

// Administra exatamente um equipamento cultural (associação "administra" 1--1).
// Gerencia as atrações desse equipamento (UC-039, UC-040, UC-041).
export default class AdministradorEquipamento extends AbcAdministrador {
  static TIPO = "AdministradorEquipamento";

  getEquipamento() {
    const row = database.get("SELECT * FROM locais WHERE administrador_id = ? AND tipo_local = 'EquipamentoCultural'", [
      this.id,
    ]);
    return row ? AbcLocal.fromRow(row) : null;
  }

  // RN-066: só atua sobre o equipamento que administra e as atrações dele.
  // recurso: o EquipamentoCultural (create) ou a Atracao (update/delete).
  can(acao, recurso = null) {
    const equipamento = this.getEquipamento();
    if (!equipamento || !recurso) return false;
    if (acao === "create:atracao") return recurso.id === equipamento.id;
    if (acao === "update:atracao" || acao === "delete:atracao") return recurso.equipamentoId === equipamento.id;
    if (acao === "read:atracoes") return recurso.id === equipamento.id;
    return false;
  }

  possuiVinculoObrigatorio() {
    return this.getEquipamento() !== null;
  }
}

AbcAdministrador.registrarTipo(AdministradorEquipamento.TIPO, AdministradorEquipamento);
