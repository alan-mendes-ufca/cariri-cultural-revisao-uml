import database from "../infra/database.js";

// Horário regular (diaSemana) ou excepcional (data, ex.: feriado). RN-021, A1 do UC-006.
// abertura e fechamento em "HH:MM". Excepcional com abertura == fechamento = fechado no dia.
export default class HorarioFuncionamento {
  constructor({ id, diaSemana = null, data = null, abertura, fechamento, excepcional = false }) {
    this.id = id;
    this.diaSemana = diaSemana;
    this.data = data;
    this.abertura = abertura;
    this.fechamento = fechamento;
    this.excepcional = Boolean(excepcional);
  }

  static fromRow(row) {
    return new HorarioFuncionamento({
      id: row.id,
      diaSemana: row.dia_semana,
      data: row.data,
      abertura: row.abertura,
      fechamento: row.fechamento,
      excepcional: row.excepcional,
    });
  }

  static findAllByLocalId(localId) {
    return database
      .all("SELECT * FROM horarios_funcionamento WHERE local_id = ? ORDER BY excepcional, dia_semana, data", [localId])
      .map(HorarioFuncionamento.fromRow);
  }

  static createForLocal(localId, horario) {
    database.run(
      `INSERT INTO horarios_funcionamento (local_id, dia_semana, data, abertura, fechamento, excepcional)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        localId,
        horario.diaSemana ?? null,
        horario.data ?? null,
        horario.abertura,
        horario.fechamento,
        horario.excepcional ? 1 : 0,
      ],
    );
  }

  get fechadoNoDia() {
    return this.abertura === this.fechamento;
  }

  // Este horário vale para o dia de dataHora?
  aplicaA(dataHora) {
    if (this.excepcional) return this.data === dataIso(dataHora);
    return this.diaSemana === dataHora.getDay();
  }

  covers(dataHora) {
    if (!this.aplicaA(dataHora) || this.fechadoNoDia) return false;
    const minutos = dataHora.getHours() * 60 + dataHora.getMinutes();
    return minutos >= paraMinutos(this.abertura) && minutos < paraMinutos(this.fechamento);
  }

  toJSON() {
    return {
      dia_semana: this.diaSemana,
      data: this.data,
      abertura: this.abertura,
      fechamento: this.fechamento,
      excepcional: this.excepcional,
    };
  }
}

function paraMinutos(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function dataIso(d) {
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}
