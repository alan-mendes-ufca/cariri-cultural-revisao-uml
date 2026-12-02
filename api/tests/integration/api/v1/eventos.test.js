import orchestrator from "tests/orchestrator.js";

const { api } = orchestrator;
let tokenPlataforma;
let tokenGastronomia;

// Ids da seed: 6 = Restaurante Coisas do Sertão (gastronomia@), 2 = Museu (museu@),
// 9 = Forró (sede 6), 10 = Feira (sem sede), 11 = Sarau (sede inativa), 12 = São João (encerrado).
const emDias = (dias, hora) => {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(hora, 0, 0, 0);
  return d.toISOString();
};

const eventoValido = (extra = {}) => ({
  nome: "Noite de cordel",
  descricao: "Leitura de cordel com violeiros.",
  cidade: "Juazeiro do Norte",
  palavrasChave: ["cordel"],
  fonteDados: "Teste automatizado",
  categoriaIds: [9], // Música: não interfere nos filtros de locais.test.js
  inicio: emDias(2, 19),
  fim: emDias(2, 22),
  ...extra,
});

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  tokenPlataforma = await orchestrator.login("plataforma@cariri.test");
  tokenGastronomia = await orchestrator.login("gastronomia@cariri.test");
});

describe("UC-009: agenda do local", () => {
  test("o perfil da sede lista os eventos publicados que ela sedia", async () => {
    const { body } = await api("/api/v1/locais/6");
    expect(body.eventos.map((e) => e.nome)).toContain("Forró pé de serra no Coisas do Sertão");
  });

  test("A2 / RN-084: evento encerrado é arquivado pelo middleware e sai da agenda", async () => {
    const { body } = await api("/api/v1/locais/6");
    expect(body.eventos.map((e) => e.nome)).not.toContain("Show de São João no Coisas do Sertão");
    const encerrado = await api("/api/v1/locais/12");
    expect(encerrado.status).toBe(404);
  });

  test("E1: evento com sede inativa fica pendente e fora da exibição", async () => {
    const { status } = await api("/api/v1/locais/11");
    expect(status).toBe(404);
  });

  test("o perfil do evento mostra a sede", async () => {
    const { body } = await api("/api/v1/locais/9");
    expect(body.sede).toEqual({ id: 6, nome: "Restaurante Coisas do Sertão", publicado: true });
    expect(body.endereco).toBeTruthy(); // herdado da sede
  });
});

describe("POST /api/v1/eventos (UC-090)", () => {
  test("administrador do estabelecimento cria evento sediado no próprio local", async () => {
    const { status, body } = await api("/api/v1/eventos", {
      method: "POST",
      token: tokenGastronomia,
      body: eventoValido({ localSedeId: 6 }),
    });
    expect(status).toBe(201);
    expect(body.estado).toBe("PUBLICADO");
    const perfil = await api("/api/v1/locais/6");
    expect(perfil.body.eventos.map((e) => e.nome)).toContain("Noite de cordel");
  });

  test("administrador da plataforma cria evento sem sede", async () => {
    const { status, body } = await api("/api/v1/eventos", {
      method: "POST",
      token: tokenPlataforma,
      body: eventoValido({ nome: "Cortejo de reisado", endereco: "Praça da Sé, Crato", cidade: "Crato" }),
    });
    expect(status).toBe(201);
    expect(body.estado).toBe("PUBLICADO");
  });

  test("A1: sem dados mínimos fica PENDENTE com a lista do que falta", async () => {
    const { status, body } = await api("/api/v1/eventos", {
      method: "POST",
      token: tokenGastronomia,
      body: eventoValido({ nome: "Evento incompleto", descricao: "", localSedeId: 6 }),
    });
    expect(status).toBe(201);
    expect(body.estado).toBe("PENDENTE");
    expect(body.pendencias).toContain("descrição");
  });

  test("E1 (RN-066): administrador local não cria evento em local de outro", async () => {
    const { status } = await api("/api/v1/eventos", {
      method: "POST",
      token: tokenGastronomia,
      body: eventoValido({ localSedeId: 2 }),
    });
    expect(status).toBe(403);
  });

  test("E1: administrador local não cria evento sem sede", async () => {
    const { status } = await api("/api/v1/eventos", { method: "POST", token: tokenGastronomia, body: eventoValido() });
    expect(status).toBe(403);
  });

  test("E2: fim antes do início", async () => {
    const { status, body } = await api("/api/v1/eventos", {
      method: "POST",
      token: tokenPlataforma,
      body: eventoValido({ inicio: emDias(2, 22), fim: emDias(2, 19) }),
    });
    expect(status).toBe(400);
    expect(body.codigo).toBe("E2");
    expect(body.campos).toEqual(["fim"]);
  });

  test("E2: sem período", async () => {
    const { status, body } = await api("/api/v1/eventos", {
      method: "POST",
      token: tokenPlataforma,
      body: eventoValido({ inicio: undefined, fim: undefined }),
    });
    expect(status).toBe(400);
    expect(body.campos).toEqual(["inicio", "fim"]);
  });

  test("E3 (CLS01): a sede não pode ser outro evento", async () => {
    const { status, body } = await api("/api/v1/eventos", {
      method: "POST",
      token: tokenPlataforma,
      body: eventoValido({ localSedeId: 9 }),
    });
    expect(status).toBe(400);
    expect(body.codigo).toBe("E3");
  });
});

describe("ST04: cancelar evento", () => {
  test("o administrador da sede cancela; o evento sai da agenda e não pode ser publicado sem reativar", async () => {
    const cancelado = await api("/api/v1/locais/9/estado", {
      method: "POST",
      token: tokenGastronomia,
      body: { acao: "desativar" },
    });
    expect(cancelado.status).toBe(200);
    expect(cancelado.body.estado).toBe("INATIVO");

    const perfil = await api("/api/v1/locais/6");
    expect(perfil.body.eventos.map((e) => e.nome)).not.toContain("Forró pé de serra no Coisas do Sertão");

    const publicar = await api("/api/v1/locais/9/estado", {
      method: "POST",
      token: tokenGastronomia,
      body: { acao: "publicar" },
    });
    expect(publicar.status).toBe(409);
  });

  test("evento encerrado não volta a ser publicado", async () => {
    const { status, body } = await api("/api/v1/locais/12/estado", {
      method: "POST",
      token: tokenPlataforma,
      body: { acao: "publicar" },
    });
    expect(status).toBe(409);
    expect(body.regra).toBe("ST04");
  });

  test("GET /api/v1/eventos?localSedeId lista todos os estados para o administrador da sede", async () => {
    const { status, body } = await api("/api/v1/eventos?localSedeId=6", { token: tokenGastronomia });
    expect(status).toBe(200);
    const estados = Object.fromEntries(body.map((e) => [e.nome, e.estado]));
    expect(estados["Show de São João no Coisas do Sertão"]).toBe("ARQUIVADO");
    expect(estados["Forró pé de serra no Coisas do Sertão"]).toBe("INATIVO");
  });

  test("reativar volta como PENDENTE; publicar devolve à agenda", async () => {
    const reativado = await api("/api/v1/locais/9/estado", {
      method: "POST",
      token: tokenGastronomia,
      body: { acao: "reativar" },
    });
    expect(reativado.body.estado).toBe("PENDENTE");

    const publicado = await api("/api/v1/locais/9/estado", {
      method: "POST",
      token: tokenGastronomia,
      body: { acao: "publicar" },
    });
    expect(publicado.body.estado).toBe("PUBLICADO");
    const perfil = await api("/api/v1/locais/6");
    expect(perfil.body.eventos.map((e) => e.nome)).toContain("Forró pé de serra no Coisas do Sertão");
  });
});
