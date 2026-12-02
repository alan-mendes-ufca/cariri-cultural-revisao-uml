import orchestrator from "tests/orchestrator.js";

const { api } = orchestrator;
let tokenPlataforma;
let tokenGastronomia;
let porNome; // eventos da seed (reais, com datas fixas), por nome

// Ids da seed: 2 = Museu de Paleontologia (museu@), 5 = Memorial Padre Cícero (INATIVO),
// 6 = Restaurante Coisas do Sertão (gastronomia@). Os testes não dependem da data
// de hoje: os eventos futuros que eles usam são criados aqui.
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

const criar = async (token, dados) => (await api("/api/v1/eventos", { method: "POST", token, body: dados })).body;

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  tokenPlataforma = await orchestrator.login("plataforma@cariri.test");
  tokenGastronomia = await orchestrator.login("gastronomia@cariri.test");
  const { body } = await api("/api/v1/eventos", { token: tokenPlataforma });
  porNome = Object.fromEntries(body.map((e) => [e.nome, e]));
});

describe("UC-009: agenda do local", () => {
  test("o perfil da sede lista os eventos publicados que ela sedia, e o evento mostra a sede", async () => {
    const evento = await criar(tokenGastronomia, eventoValido({ nome: "Forró de teste", localSedeId: 6 }));
    expect(evento.estado).toBe("PUBLICADO");

    const sede = await api("/api/v1/locais/6");
    expect(sede.body.eventos.map((e) => e.nome)).toContain("Forró de teste");

    const perfil = await api(`/api/v1/locais/${evento.id}`);
    expect(perfil.body.sede).toEqual({ id: 6, nome: "Restaurante Coisas do Sertão", publicado: true });
    expect(perfil.body.endereco).toBeTruthy(); // herdado da sede
  });

  test("A2 / RN-084: evento real já encerrado é arquivado pelo middleware e não tem perfil", async () => {
    const unae = porNome["Festival Unaé – Sonhar o Futuro (2ª edição)"];
    expect(unae.estado).toBe("ARQUIVADO");
    expect((await api(`/api/v1/locais/${unae.id}`)).status).toBe(404);
  });

  test("E1: evento com sede inativa fica pendente e fora da exibição", async () => {
    const evento = await criar(tokenPlataforma, eventoValido({ nome: "Sarau de teste", localSedeId: 5 }));
    expect(evento.estado).toBe("PENDENTE");
    expect(evento.pendencias).toContain("sede publicada");
    expect((await api(`/api/v1/locais/${evento.id}`)).status).toBe(404);
  });
});

describe("POST /api/v1/eventos (UC-090)", () => {
  test("administrador da plataforma cria evento sem sede", async () => {
    const evento = await criar(
      tokenPlataforma,
      eventoValido({ nome: "Cortejo de reisado", endereco: "Praça da Sé, Crato", cidade: "Crato" }),
    );
    expect(evento.estado).toBe("PUBLICADO");
  });

  test("A1: sem dados mínimos fica PENDENTE com a lista do que falta", async () => {
    const evento = await criar(tokenGastronomia, eventoValido({ nome: "Evento incompleto", descricao: "", localSedeId: 6 }));
    expect(evento.estado).toBe("PENDENTE");
    expect(evento.pendencias).toContain("descrição");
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
    const unae = porNome["Festival Unaé – Sonhar o Futuro (2ª edição)"];
    const { status, body } = await api("/api/v1/eventos", {
      method: "POST",
      token: tokenPlataforma,
      body: eventoValido({ localSedeId: unae.id }),
    });
    expect(status).toBe(400);
    expect(body.codigo).toBe("E3");
  });
});

describe("ST04: cancelar, reativar e publicar", () => {
  test("cancelar tira da agenda; publicar sem reativar é bloqueado; reativar e publicar devolve", async () => {
    const evento = await criar(tokenGastronomia, eventoValido({ nome: "Show para cancelar", localSedeId: 6 }));
    const estado = (acao) =>
      api(`/api/v1/locais/${evento.id}/estado`, { method: "POST", token: tokenGastronomia, body: { acao } });

    expect((await estado("desativar")).body.estado).toBe("INATIVO");
    let agenda = (await api("/api/v1/locais/6")).body.eventos.map((e) => e.nome);
    expect(agenda).not.toContain("Show para cancelar");

    expect((await estado("publicar")).status).toBe(409);
    expect((await estado("reativar")).body.estado).toBe("PENDENTE");
    expect((await estado("publicar")).body.estado).toBe("PUBLICADO");
    agenda = (await api("/api/v1/locais/6")).body.eventos.map((e) => e.nome);
    expect(agenda).toContain("Show para cancelar");
  });

  test("evento encerrado não volta a ser publicado", async () => {
    const unae = porNome["Festival Unaé – Sonhar o Futuro (2ª edição)"];
    const { status, body } = await api(`/api/v1/locais/${unae.id}/estado`, {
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
    expect(body.every((e) => e.local_sede_id === 6)).toBe(true);
  });
});
