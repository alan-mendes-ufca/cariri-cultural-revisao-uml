import orchestrator from "tests/orchestrator.js";

const { api } = orchestrator;

beforeAll(async () => {
  await orchestrator.waitForAllServices();
});

describe("GET /api/v1/locais (UC-004, UC-005, UC-069)", () => {
  test("pesquisa por termo sem diferenciar acentos e só traz publicados", async () => {
    const { status, body } = await api("/api/v1/locais?termo=PADRE%20CICERO");
    expect(status).toBe(200);
    const nomes = body.resultados.map((r) => r.nome);
    expect(nomes).toContain("Estátua do Padre Cícero (Colina do Horto)");
    expect(nomes).not.toContain("Memorial Padre Cícero"); // INATIVO
    expect(body.resultados.every((r) => r.estado === "PUBLICADO")).toBe(true);
  });

  test("local PENDENTE não aparece na busca (RN-068)", async () => {
    const { body } = await api("/api/v1/locais?termo=noza");
    expect(body.resultados.map((r) => r.nome)).not.toContain("Centro de Cultura Popular Mestre Noza");
  });

  test("UC-004 A1: sem resultado, sugere categorias", async () => {
    const { status, body } = await api("/api/v1/locais?termo=inexistentexyz");
    expect(status).toBe(200);
    expect(body.total).toBe(0);
    expect(body.sugestoes).toContain("Museu");
  });

  test("UC-005: filtra por categoria aprovada", async () => {
    const { body } = await api("/api/v1/locais?categorias=Comida%20regional");
    // A seed pode ter mais de um restaurante regional: o que importa é o filtro.
    expect(body.resultados.map((r) => r.nome)).toContain("Restaurante Coisas do Sertão");
    expect(body.resultados.every((r) => r.categorias.includes("Comida regional"))).toBe(true);
  });

  test("UC-005 A2: informa qual filtro não retornou resultado", async () => {
    const { body } = await api("/api/v1/locais?categorias=Museu,Memorial");
    expect(body.resultados.map((r) => r.nome)).toEqual(["Museu de Paleontologia Plácido Cidade Nuvens"]);
    expect(body.filtros_sem_resultado).toEqual(["Memorial"]);
  });

  test("UC-005: um local pode ter várias categorias (Museu e Família)", async () => {
    const { body } = await api("/api/v1/locais?categorias=Fam%C3%ADlia");
    const museu = body.resultados.find((r) => r.nome === "Museu de Paleontologia Plácido Cidade Nuvens");
    expect(museu.categorias).toEqual(["Família", "Museu"]);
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
    const { status, body } = await api("/api/v1/locais/2");
    expect(status).toBe(200);
    expect(body.nome).toBe("Museu de Paleontologia Plácido Cidade Nuvens");
    expect(body.imagens).toHaveLength(4);
    expect(typeof body.aberto_agora).toBe("boolean");
    const atracoes = body.atracoes.map((a) => a.titulo);
    expect(atracoes).toContain("Exposição de fósseis da Chapada do Araripe");
    expect(body.atracoes.every((a) => a.estado === "PUBLICADO")).toBe(true);
    expect(body.alerta_procedencia).toMatch(/desatualizados/); // fonte de 2024
  });

  test("E2: sem data de verificação gera alerta sem esconder os dados", async () => {
    const { body } = await api("/api/v1/locais/1");
    expect(body.alerta_procedencia).toMatch(/não informada/);
    expect(body.endereco).toBeTruthy();
  });

  test("perfil de estabelecimento mostra só ofertas publicadas e vigentes", async () => {
    const { body } = await api("/api/v1/locais/6");
    // Outros arquivos de teste também criam ofertas aqui; o que importa é o filtro.
    const titulos = body.ofertas.map((o) => o.titulo);
    expect(titulos).toContain("Almoço regional no self-service");
    expect(titulos).not.toContain("Semana do baião de dois"); // PENDENTE
    expect(titulos).not.toContain("Jantar de São João"); // ARQUIVADO
  });

  test("E1: local pendente não tem perfil público", async () => {
    const { status, body } = await api("/api/v1/locais/3");
    expect(status).toBe(404);
    expect(body.codigo).toBe("E1");
  });
});
