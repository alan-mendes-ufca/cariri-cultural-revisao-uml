import database from "infra/database.js";
import orchestrator from "tests/orchestrator.js";

// {a sede não é um Evento} (CLS01) garantido pelo próprio banco, mesmo
// para gravações que não passam por Evento.validateSede.
// Ids da seed: 6 = Restaurante Coisas do Sertão, 9 = Forró (Evento), 10 = Feira (Evento, sem sede).

beforeAll(async () => {
  await orchestrator.waitForAllServices();
});

const inserirEvento = (localSedeId) =>
  database.run(
    `INSERT INTO locais (tipo_local, nome, cidade, inicio, fim, local_sede_id)
     VALUES ('Evento', 'Gravação direta', 'Crato', '2030-01-01T19:00:00.000Z', '2030-01-01T22:00:00.000Z', ?)`,
    [localSedeId],
  );

describe("gatilhos locais_sede_nao_e_evento", () => {
  test("INSERT com sede que é Evento é recusado", () => {
    expect(() => inserirEvento(9)).toThrow();
    const row = database.get("SELECT id FROM locais WHERE nome = 'Gravação direta'");
    expect(row).toBeUndefined();
  });

  test("UPDATE que aponta a sede para um Evento é recusado", () => {
    expect(() => database.run("UPDATE locais SET local_sede_id = 9 WHERE id = 10")).toThrow();
    expect(database.get("SELECT local_sede_id FROM locais WHERE id = 10").local_sede_id).toBeNull();
  });

  test("sede que não é Evento continua aceita", () => {
    const { lastInsertRowid } = inserirEvento(6);
    expect(Number(lastInsertRowid)).toBeGreaterThan(0);
    database.run("DELETE FROM locais WHERE id = ?", [Number(lastInsertRowid)]);
  });
});
