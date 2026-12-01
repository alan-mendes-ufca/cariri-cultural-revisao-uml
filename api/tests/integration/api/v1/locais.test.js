import orchestrator from "tests/orchestrator.js";

const { api } = orchestrator;

beforeAll(async () => {
  await orchestrator.waitForAllServices();
});

describe("GET /api/v1/locais (UC-004, UC-005, UC-069)", () => {
  test("pesquisa por termo sem diferenciar acentos e só traz publicados", async () => {
    const { status, body } = await api("/api/v1/locais?termo=RABECA");
    expect(status).toBe(200);
    const nomes = body.resultados.map((r) => r.nome);
    expect(nomes).toEqual(expect.arrayContaining(["Memorial da Rabeca", "Noite de Rabeca e Reisado"]));
    expect(body.resultados.every((r) => r.estado === "PUBLICADO")).toBe(true);
  });

  test("local PENDENTE não aparece na busca (RN-068)", async () => {
    const { body } = await api("/api/v1/locais?termo=teatro");
    expect(body.resultados.map((r) => r.nome)).not.toContain("Teatro Serra Verde");
  });

  test("UC-004 A1: sem resultado, sugere categorias", async () => {
    const { status, body } = await api("/api/v1/locais?termo=inexistentexyz");
    expect(status).toBe(200);
    expect(body.total).toBe(0);
    expect(body.sugestoes).toContain("Museu");
  });

  test("UC-005: filtra por categoria aprovada", async () => {
    const { body } = await api("/api/v1/locais?categorias=Café");
    expect(body.resultados.map((r) => r.nome)).toEqual(["Café da Chapada"]);
  });

  test("UC-005 A2: informa qual filtro não retornou resultado", async () => {
    const { body } = await api("/api/v1/locais?categorias=Museu,Teatro");
    expect(body.resultados.map((r) => r.nome)).toEqual(["Memorial da Rabeca"]);
    expect(body.filtros_sem_resultado).toEqual(["Teatro"]);
  });

  test("UC-069 E1: categoria fora da taxonomia aprovada", async () => {
    const { status, body } = await api("/api/v1/locais?categorias=Balada");
    expect(status).toBe(400);
    expect(body.codigo).toBe("E1");
    expect(body.regra).toBe("RN-004");
  });

  test("UC-069 E2: termo curto demais", async () => {
    const { status, body } = await api("/api/v1/locais?termo=a");
    expect(status).toBe(400);
    expect(body.codigo).toBe("E2");
  });

  test("UC-069 E2: sem termo e sem categoria", async () => {
    const { status } = await api("/api/v1/locais");
    expect(status).toBe(400);
  });
});

describe("GET /api/v1/locais/:id (UC-006)", () => {
  test("perfil consolidado de um local publicado", async () => {
    const { status, body } = await api("/api/v1/locais/1");
    expect(status).toBe(200);
    expect(body.nome).toBe("Memorial da Rabeca");
    expect(body.imagens).toHaveLength(3);
    expect(typeof body.aberto_agora).toBe("boolean");
    const atracoes = body.atracoes.map((a) => a.titulo);
    expect(atracoes).toContain("Exposição Mestres da Rabeca");
    expect(atracoes).not.toContain("Oficina de construção de rabeca"); // PENDENTE não aparece
    expect(body.atracoes.every((a) => a.estado === "PUBLICADO")).toBe(true);
    expect(body.alerta_procedencia).toBeNull();
  });

  test("E2: procedência antiga gera alerta sem esconder os dados", async () => {
    const { body } = await api("/api/v1/locais/2");
    expect(body.alerta_procedencia).toMatch(/desatualizados/);
    expect(body.endereco).toBeTruthy();
  });

  test("perfil de estabelecimento mostra só ofertas publicadas e vigentes", async () => {
    const { body } = await api("/api/v1/locais/4");
    expect(body.ofertas.map((o) => o.titulo)).toEqual(["Almoço com forró pé de serra"]);
  });

  test("E1: local pendente não tem perfil público", async () => {
    const { status, body } = await api("/api/v1/locais/3");
    expect(status).toBe(404);
    expect(body.codigo).toBe("E1");
  });
});
