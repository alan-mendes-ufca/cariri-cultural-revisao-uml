import orchestrator from "tests/orchestrator.js";

const { api, diasAPartirDeHoje } = orchestrator;
let token;

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  token = await orchestrator.login("gastronomia@cariri.test");
});

const oferta = () => ({
  titulo: "Café com cuscuz",
  descricao: "Café regional completo.",
  responsavel: "Gerência",
  inicioValidade: diasAPartirDeHoje(0),
  fimValidade: diasAPartirDeHoje(15),
});

describe("Ciclo de vida da Oferta (UC-044, UC-045, UC-046 / ST02)", () => {
  test("UC-044: dados completos e estabelecimento ativo → PUBLICADO", async () => {
    const { status, body } = await api("/api/v1/estabelecimentos/6/ofertas", { method: "POST", token, body: oferta() });
    expect(status).toBe(201);
    expect(body.estado).toBe("PUBLICADO");
    expect(body.vigente).toBe(true);
  });

  test("UC-044 A1: estabelecimento não publicado → PENDENTE", async () => {
    const { body } = await api("/api/v1/estabelecimentos/7/ofertas", { method: "POST", token, body: oferta() });
    expect(body.estado).toBe("PENDENTE");
    expect(body.pendencias).toContain("estabelecimento ativo");
  });

  test("UC-044 E2: fim da validade anterior ao início", async () => {
    const { status, body } = await api("/api/v1/estabelecimentos/6/ofertas", {
      method: "POST",
      token,
      body: { ...oferta(), fimValidade: diasAPartirDeHoje(-1) },
    });
    expect(status).toBe(400);
    expect(body.campos).toEqual(["fimValidade"]);
  });

  test("UC-044 E1: estabelecimento que não é do administrador", async () => {
    const outro = await orchestrator.login("horto@cariri.test");
    const { status } = await api("/api/v1/estabelecimentos/6/ofertas", { method: "POST", token: outro, body: oferta() });
    expect(status).toBe(403);
  });

  test("UC-045: PUBLICADO → PENDENTE ao apagar o responsável, e volta ao completar", async () => {
    const criada = await api("/api/v1/estabelecimentos/6/ofertas", { method: "POST", token, body: oferta() });
    const pendente = await api(`/api/v1/ofertas/${criada.body.id}`, {
      method: "PATCH",
      token,
      body: { responsavel: "" },
    });
    expect(pendente.body.estado).toBe("PENDENTE");
    const publicada = await api(`/api/v1/ofertas/${criada.body.id}`, {
      method: "PATCH",
      token,
      body: { responsavel: "Dona Maria" },
    });
    expect(publicada.body.estado).toBe("PUBLICADO");
  });

  test("ST02: ARQUIVADO → PUBLICADO pela edição é bloqueado", async () => {
    const { status, body } = await api("/api/v1/ofertas/3", {
      method: "PATCH",
      token,
      body: { fimValidade: diasAPartirDeHoje(30) },
    });
    expect(status).toBe(409);
    expect(body.codigo).toBe("TRANSICAO_INVALIDA");
    expect(body.regra).toBe("ST02");
  });

  test("UC-046: remover → INATIVO; remover de novo é E2", async () => {
    const criada = await api("/api/v1/estabelecimentos/6/ofertas", { method: "POST", token, body: oferta() });
    const removida = await api(`/api/v1/ofertas/${criada.body.id}`, { method: "DELETE", token });
    expect(removida.body.estado).toBe("INATIVO");
    const deNovo = await api(`/api/v1/ofertas/${criada.body.id}`, { method: "DELETE", token });
    expect(deNovo.status).toBe(409);
    expect(deNovo.body.codigo).toBe("E2");
  });
});
