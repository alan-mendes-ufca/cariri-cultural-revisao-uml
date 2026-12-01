import orchestrator from "tests/orchestrator.js";

const { api } = orchestrator;
let tokenPlataforma;
let tokenMemorial;

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  tokenPlataforma = await orchestrator.login("plataforma@cariri.test");
  tokenMemorial = await orchestrator.login("horto@cariri.test");
});

describe("POST /api/v1/equipamentos (UC-034 / SEQ07)", () => {
  test("A1: cadastro sem os dados mínimos fica PENDENTE com a lista do que falta", async () => {
    const { status, body } = await api("/api/v1/equipamentos", {
      method: "POST",
      token: tokenPlataforma,
      body: { nome: "Biblioteca do Sítio", cidade: "Nova Olinda", categoriaIds: [4] },
    });
    expect(status).toBe(201);
    expect(body.estado).toBe("PENDENTE");
    expect(body.pendencias).toContain("fotos reais (0 de 3)");
  });

  test("E2: sem nenhuma categoria (classificado em 1..*)", async () => {
    const { status, body } = await api("/api/v1/equipamentos", {
      method: "POST",
      token: tokenPlataforma,
      body: { nome: "Casa sem categoria", cidade: "Crato", categoriaIds: [] },
    });
    expect(status).toBe(400);
    expect(body.campos).toContain("categorias");
  });

  test("A2 (RN-095): nome já cadastrado na mesma cidade", async () => {
    const { status, body } = await api("/api/v1/equipamentos", {
      method: "POST",
      token: tokenPlataforma,
      body: { nome: "museu de paleontologia plácido cidade nuvens", cidade: "Santana do Cariri", categoriaIds: [1] },
    });
    expect(status).toBe(409);
    expect(body.codigo).toBe("A2");
  });

  test("E1: perfil sem permissão", async () => {
    const { status } = await api("/api/v1/equipamentos", {
      method: "POST",
      token: tokenMemorial,
      body: { nome: "Outro", cidade: "Crato", categoriaIds: [1] },
    });
    expect(status).toBe(403);
  });
});

describe("POST /api/v1/locais/:id/estado (ST03)", () => {
  test("desativar oculta o equipamento e as atrações; publicar sem reativar é bloqueado", async () => {
    const desativado = await api("/api/v1/locais/2/estado", {
      method: "POST",
      token: tokenPlataforma,
      body: { acao: "desativar" },
    });
    expect(desativado.body.estado).toBe("INATIVO");
    expect((await api("/api/v1/locais/2")).status).toBe(404);

    const bloqueado = await api("/api/v1/locais/2/estado", {
      method: "POST",
      token: tokenPlataforma,
      body: { acao: "publicar" },
    });
    expect(bloqueado.status).toBe(409);
    expect(bloqueado.body.regra).toBe("ST03");

    const reativado = await api("/api/v1/locais/2/estado", {
      method: "POST",
      token: tokenPlataforma,
      body: { acao: "reativar" },
    });
    expect(reativado.body.estado).toBe("PENDENTE");

    const publicado = await api("/api/v1/locais/2/estado", {
      method: "POST",
      token: tokenPlataforma,
      body: { acao: "publicar" },
    });
    expect(publicado.body.estado).toBe("PUBLICADO");

    // RN-071/RN-072: a atração do museu volta a aparecer no perfil
    const perfil = await api("/api/v1/locais/2");
    expect(perfil.body.atracoes.map((a) => a.titulo)).toContain("Exposição de fósseis da Chapada do Araripe");
  });
});
