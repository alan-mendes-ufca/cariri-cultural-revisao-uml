import orchestrator from "tests/orchestrator.js";

const { api, SENHA_TESTE } = orchestrator;

beforeAll(async () => {
  await orchestrator.waitForAllServices();
});

describe("POST /api/v1/sessoes (UC-038)", () => {
  test("credenciais válidas abrem uma sessão", async () => {
    const { status, body } = await api("/api/v1/sessoes", {
      method: "POST",
      body: { email: "memorial@cariri.test", senha: SENHA_TESTE },
    });
    expect(status).toBe(201);
    expect(body.token).toHaveLength(96);
    expect(body.administrador.perfil).toBe("AdministradorEquipamento");
    expect(body.administrador.senhaHash).toBeUndefined();
  });

  test("E1: senha errada", async () => {
    const { status, body } = await api("/api/v1/sessoes", {
      method: "POST",
      body: { email: "memorial@cariri.test", senha: "senha-errada" },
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

  test("E3: conta sem vínculo obrigatório", async () => {
    const { status, body } = await api("/api/v1/sessoes", {
      method: "POST",
      body: { email: "semvinculo@cariri.test", senha: SENHA_TESTE },
    });
    expect(status).toBe(403);
    expect(body.codigo).toBe("E3");
  });

  test("logout expira a sessão", async () => {
    const token = await orchestrator.login("casa@cariri.test");
    expect((await api("/api/v1/sessoes", { method: "DELETE", token })).status).toBe(200);
    const depois = await api("/api/v1/administrador", { token });
    expect(depois.status).toBe(401);
  });
});
