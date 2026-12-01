import orchestrator from "tests/orchestrator.js";

const { api, SENHA_TESTE } = orchestrator;

beforeAll(async () => {
  await orchestrator.waitForAllServices();
});

describe("POST /api/v1/sessoes (UC-038)", () => {
  test("credenciais válidas abrem uma sessão", async () => {
    const { status, body } = await api("/api/v1/sessoes", {
      method: "POST",
      body: { email: "horto@cariri.test", senha: SENHA_TESTE },
    });
    expect(status).toBe(201);
    expect(body.token).toHaveLength(96);
    expect(body.administrador.perfil).toBe("AdministradorEquipamento");
    expect(body.administrador.senhaHash).toBeUndefined();
  });

  test("E1: senha errada", async () => {
    const { status, body } = await api("/api/v1/sessoes", {
      method: "POST",
      body: { email: "horto@cariri.test", senha: "senha-errada" },
    });
    expect(status).toBe(401);
    expect(body.codigo).toBe("E1");
  });

  test("E1: e-mail inexistente recebe a mesma mensagem", async () => {
    const { status, body } = await api("/api/v1/sessoes", {
      method: "POST",
      body: { email: "ninguem@cariri.test", senha: SENHA_TESTE },
    });
    expect(status).toBe(401);
    expect(body.message).toBe("E-mail ou senha não conferem.");
  });

  test("E2: conta inativa", async () => {
    const { status, body } = await api("/api/v1/sessoes", {
      method: "POST",
      body: { email: "inativo@cariri.test", senha: SENHA_TESTE },
    });
    expect(status).toBe(403);
    expect(body.codigo).toBe("E2");
  });

  test("A1: conta sem vínculo entra com permissões limitadas e é avisada", async () => {
    const { status, body } = await api("/api/v1/sessoes", {
      method: "POST",
      body: { email: "semvinculo@cariri.test", senha: SENHA_TESTE },
    });
    expect(status).toBe(201);
    expect(body.aviso).toMatch(/não está vinculada/);

    const painel = await api("/api/v1/administrador", { token: body.token });
    expect(painel.status).toBe(200);
    expect(painel.body.locais).toEqual([]);

    // RN-067: sem vínculo, nenhuma ação de gestão é liberada.
    const atracao = await api("/api/v1/equipamentos/2/atracoes", {
      method: "POST",
      token: body.token,
      body: { titulo: "Tentativa", descricao: "Não deveria ser criada" },
    });
    expect(atracao.status).toBe(403);
  });

  test("conta com vínculo não recebe aviso", async () => {
    const { body } = await api("/api/v1/sessoes", {
      method: "POST",
      body: { email: "museu@cariri.test", senha: SENHA_TESTE },
    });
    expect(body.aviso).toBeNull();
  });

  test("logout expira a sessão", async () => {
    const token = await orchestrator.login("museu@cariri.test");
    expect((await api("/api/v1/sessoes", { method: "DELETE", token })).status).toBe(200);
    const depois = await api("/api/v1/administrador", { token });
    expect(depois.status).toBe(401);
  });
});
