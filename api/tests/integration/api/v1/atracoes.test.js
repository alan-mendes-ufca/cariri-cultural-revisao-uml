import orchestrator from "tests/orchestrator.js";

const { api } = orchestrator;
let tokenMemorial;
let tokenCasa;

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  tokenMemorial = await orchestrator.login("memorial@cariri.test");
  tokenCasa = await orchestrator.login("casa@cariri.test");
});

const completa = {
  titulo: "Roda de conversa com mestres",
  descricao: "Encontro mensal com mestres da cultura popular.",
  horariosVisitacao: "Último sábado do mês, 15h",
  localizacao: "Auditório",
  acessibilidade: "Intérprete de Libras",
  contato: "(88) 90000-0001",
};

describe("POST /api/v1/equipamentos/:id/atracoes (UC-039 / SEQ05)", () => {
  test("dados mínimos completos e equipamento ativo → PUBLICADO, com auditoria", async () => {
    const { status, body } = await api("/api/v1/equipamentos/1/atracoes", {
      method: "POST",
      token: tokenMemorial,
      body: completa,
    });
    expect(status).toBe(201);
    expect(body.estado).toBe("PUBLICADO");

    const auditoria = await api(`/api/v1/auditoria?recurso=Atracao&id=${body.id}`, { token: tokenMemorial });
    expect(auditoria.body[0].tipo_acao).toBe("CRIACAO");
  });

  test("A1: faltam dados mínimos → PENDENTE com pendências", async () => {
    const { status, body } = await api("/api/v1/equipamentos/1/atracoes", {
      method: "POST",
      token: tokenMemorial,
      body: { titulo: "Ensaio aberto", descricao: "Ensaio do grupo da casa." },
    });
    expect(status).toBe(201);
    expect(body.estado).toBe("PENDENTE");
    expect(body.pendencias).toContain("localização");
  });

  test("E1 (RN-066): equipamento de outro administrador", async () => {
    const { status, body } = await api("/api/v1/equipamentos/1/atracoes", {
      method: "POST",
      token: tokenCasa,
      body: completa,
    });
    expect(status).toBe(403);
    expect(body.regra).toBe("RN-066");
  });

  test("E2: dados inválidos", async () => {
    const { status, body } = await api("/api/v1/equipamentos/1/atracoes", {
      method: "POST",
      token: tokenMemorial,
      body: { titulo: "" },
    });
    expect(status).toBe(400);
    expect(body.campos).toEqual(["titulo", "descricao"]);
  });

  test("sem sessão (RN-023)", async () => {
    const { status, body } = await api("/api/v1/equipamentos/1/atracoes", { method: "POST", body: completa });
    expect(status).toBe(401);
    expect(body.regra).toBe("RN-023");
  });
});

describe("PATCH e DELETE /api/v1/atracoes/:id (UC-040, UC-041)", () => {
  test("editar completa os dados e publica; remover inativa; remover de novo é E2", async () => {
    const criada = await api("/api/v1/equipamentos/1/atracoes", {
      method: "POST",
      token: tokenMemorial,
      body: { titulo: "Visita noturna", descricao: "Visita guiada à noite." },
    });
    expect(criada.body.estado).toBe("PENDENTE");

    const editada = await api(`/api/v1/atracoes/${criada.body.id}`, {
      method: "PATCH",
      token: tokenMemorial,
      body: completa,
    });
    expect(editada.status).toBe(200);
    expect(editada.body.estado).toBe("PUBLICADO");

    const removida = await api(`/api/v1/atracoes/${criada.body.id}`, { method: "DELETE", token: tokenMemorial });
    expect(removida.body.estado).toBe("INATIVO");

    const deNovo = await api(`/api/v1/atracoes/${criada.body.id}`, { method: "DELETE", token: tokenMemorial });
    expect(deNovo.status).toBe(409);
    expect(deNovo.body.codigo).toBe("E2");

    const historico = await api(`/api/v1/auditoria?recurso=Atracao&id=${criada.body.id}`, { token: tokenMemorial });
    expect(historico.body.map((r) => r.tipo_acao)).toEqual(["CRIACAO", "EDICAO", "REMOCAO"]);
    expect(historico.body[1].conteudo_anterior.estado).toBe("PENDENTE"); // RN-075
  });
});
