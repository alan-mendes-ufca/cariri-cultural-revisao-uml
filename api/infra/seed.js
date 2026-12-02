// Dados de exemplo com LOCAIS REAIS do Cariri.
//
// - Endereços, telefones, horários e descrições vêm das fontes citadas em
//   `fonteDados` de cada local (consultadas em 30/11/2026). Onde as fontes
//   divergem ou não informam, o campo ficou vazio: o local fica PENDENTE
//   (RN-068) em vez de receber um dado inventado.
// - Sem data de verificação própria, `dataUltimaVerificacao` fica vazia ou
//   recebe a data da fonte, e o perfil mostra o alerta de procedência (RN-081).
// - Fotos: Wikimedia Commons, com autor e licença na legenda
//   (infra/fotos-commons.json). Nos restaurantes não há foto livre do local:
//   são fotos ILUSTRATIVAS de pratos típicos (foto_real = false).
// - Os EVENTOS são reais (agendas Fooba e Leia Sempre Brasil, Prefeitura de
//   Juazeiro), com datas fixas: os que já passaram aparecem arquivados.
// - As OFERTAS são fictícias, só para demonstrar o UC-044/045/046, e dizem isso
//   na própria descrição.
// - As contas de administrador são contas de teste (senha: SENHA_TESTE):
//   plataforma@cariri.test    AdministradorPlataforma
//   horto@cariri.test         AdministradorEquipamento    → Estátua do Padre Cícero (Horto)
//   museu@cariri.test         AdministradorEquipamento    → Museu de Paleontologia
//   gastronomia@cariri.test   AdministradorEstabelecimento → 7 restaurantes
//   inativo@cariri.test       conta inativa (UC-038 E2)
//   semvinculo@cariri.test    sem local vinculado (UC-038 A1)

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import database from "./database.js";
import {
  AbcAdministrador,
  AbcLocal,
  Atracao,
  Categoria,
  EquipamentoCultural,
  EstabelecimentoGastronomico,
  Evento,
  Oferta,
} from "../models/index.js";
import { dataIso } from "../models/HorarioFuncionamento.js";

export const SENHA_TESTE = "cariri-teste-2026";

const fotosCommons = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "fotos-commons.json"), "utf8"));

// Legenda com crédito, exigido pelas licenças CC BY e CC BY-SA.
function fotos(grupo, { ilustrativas = false, limite = 4 } = {}) {
  return fotosCommons[grupo].slice(0, limite).map((f) => ({
    url: f.url,
    legenda: `${ilustrativas ? "Imagem ilustrativa. " : ""}Foto: ${f.autor} · ${f.licenca} · Wikimedia Commons`,
    fotoReal: !ilustrativas,
  }));
}

function diasAPartirDeHoje(dias) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return dataIso(d);
}

// Data e hora no fuso do Cariri (UTC-3): emFortaleza("2026-12-04T18:00").
const emFortaleza = (dataHora) => new Date(`${dataHora}:00-03:00`).toISOString();

// Cadastra um evento real pelo UC-090. A validação recusa fim no passado (E2),
// então um evento que já terminou é cadastrado com um período provisório e
// recebe o período real em seguida; o middleware controller.expireEventos o
// arquiva na primeira consulta (RN-084), como aconteceria com o tempo.
function cadastrarEventoReal(dados) {
  if (new Date(dados.fim) >= new Date()) return Evento.create(dados);
  const dia = 86_400_000;
  const evento = Evento.create({
    ...dados,
    inicio: new Date(Date.now() + dia).toISOString(),
    fim: new Date(Date.now() + 2 * dia).toISOString(),
  });
  database.run("UPDATE locais SET inicio = ?, fim = ? WHERE id = ?", [dados.inicio, dados.fim, evento.id]);
  return evento;
}

const todosOsDias = (abertura, fechamento) =>
  [0, 1, 2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, abertura, fechamento }));

export async function seed() {
  // ---------- Categorias (RN-004) ----------
  const cat = {};
  for (const nome of ["Museu", "Monumento", "Memorial", "Centro cultural", "Comida regional", "Churrascaria", "Bar e restaurante", "Família", "Música", "Pizzaria", "Frutos do mar", "Cinema", "Festa religiosa", "Lazer e natureza", "Igreja"]) {
    cat[nome] = Categoria.create({ nome });
  }
  Categoria.create({ nome: "Balada", aprovada: false }); // fora da taxonomia aprovada (UC-069 E1)

  // ---------- Contas de teste ----------
  const novo = (tipoAdmin, nome, email, ativo = true) =>
    AbcAdministrador.create({ tipoAdmin, nome, email, senha: SENHA_TESTE, ativo });

  await novo("AdministradorPlataforma", "Equipe Cariri Cultural", "plataforma@cariri.test");
  const admHorto = await novo("AdministradorEquipamento", "Gestão do Horto (conta de teste)", "horto@cariri.test");
  const admMuseu = await novo("AdministradorEquipamento", "Gestão do Museu (conta de teste)", "museu@cariri.test");
  const admGastronomia = await novo("AdministradorEstabelecimento", "Gestão gastronômica (conta de teste)", "gastronomia@cariri.test");
  await novo("AdministradorEquipamento", "Conta desativada (teste)", "inativo@cariri.test", false);
  await novo("AdministradorEquipamento", "Conta sem vínculo (teste)", "semvinculo@cariri.test");

  // ---------- 1. Estátua do Padre Cícero, Colina do Horto ----------
  // Fonte: Wikipédia (Estátua do Padre Cícero na colina do Horto) e Diário do Nordeste
  // (endereço e horário do Horto: Colina do Horto, s/n, 63012-010, diariamente das 6h às 19h).
  const horto = EquipamentoCultural.create({
    nome: "Estátua do Padre Cícero (Colina do Horto)",
    descricao:
      "Monumento de 30 metros com a base, esculpido por Armando Lacerda e inaugurado em 1º de novembro de 1969. " +
      "No local há um pequeno museu e uma igreja, e do alto se avistam a cidade e a Chapada do Araripe. " +
      "É um dos pontos mais visitados de Juazeiro do Norte.",
    cidade: "Juazeiro do Norte",
    endereco: "Colina do Horto, s/n - CEP 63012-010",
    palavrasChave: ["padre cícero", "horto", "estátua", "romaria", "mirante"],
    fonteDados: "Wikipédia; Diário do Nordeste (equipamentos turísticos do Cariri)",
    dataUltimaVerificacao: null,
    categoriaIds: [cat["Monumento"].id],
    administradorId: admHorto.id,
    tipo: "Monumento",
    horarios: todosOsDias("06:00", "19:00"),
    imagens: fotos("horto"),
  });

  // ---------- 2. Museu de Paleontologia Plácido Cidade Nuvens (URCA) ----------
  // Fonte: URCA (relatório da Pró-Reitoria de Extensão, 2024), Diário do Nordeste e Catraca Livre.
  const museu = EquipamentoCultural.create({
    nome: "Museu de Paleontologia Plácido Cidade Nuvens",
    descricao:
      "Museu da Universidade Regional do Cariri (URCA) com cerca de 300 fósseis da Chapada do Araripe, " +
      "entre eles pterossauros e dinossauros.",
    cidade: "Santana do Cariri",
    endereco: "Rua Plácido Cidade Nuvens, 326 - Centro",
    palavrasChave: ["fósseis", "paleontologia", "pterossauro", "dinossauro", "urca", "geopark"],
    contato: "(88) 3545-1206",
    regrasDoLocal: "Visitas em grupo precisam de agendamento prévio com a administração do museu.",
    fonteDados: "URCA, relatório da Pró-Reitoria de Extensão (2024); Diário do Nordeste",
    dataUltimaVerificacao: "2024-03-01",
    categoriaIds: [cat["Museu"].id, cat["Família"].id], // público tratado como categoria (1..*)
    administradorId: admMuseu.id,
    tipo: "Museu de paleontologia",
    horarios: [
      ...[2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, abertura: "09:00", fechamento: "16:00" })),
      { diaSemana: 0, abertura: "09:00", fechamento: "14:00" },
    ],
    imagens: fotos("museu"),
  });

  // ---------- 3. Centro de Cultura Popular Mestre Noza ----------
  // Fonte: Diário do Nordeste; O Povo (Rua São Luiz, 96). As fontes divergem no endereço
  // e não informam horário; só há 2 fotos livres → fica PENDENTE.
  EquipamentoCultural.create({
    nome: "Centro de Cultura Popular Mestre Noza",
    descricao:
      "Há quase quatro décadas abriga e forma escultores em madeira, barro, palha, metal e outras tipologias " +
      "de artesanato. Os artesãos vendem as peças diretamente aos visitantes.",
    cidade: "Juazeiro do Norte",
    endereco: "Rua São Luiz, 96 - Centro",
    palavrasChave: ["artesanato", "xilogravura", "mestre noza", "escultura"],
    fonteDados: "Diário do Nordeste; O Povo (endereço divergente entre as fontes)",
    categoriaIds: [cat["Centro cultural"].id],
    tipo: "Centro de artesanato",
    imagens: fotos("noza"),
  });

  // ---------- 4. Fundação Casa Grande – Memorial do Homem Kariri ----------
  // Fonte: CNN Brasil (endereço, telefone, 9h às 17h; dias não informados). Só 1 foto livre → PENDENTE.
  EquipamentoCultural.create({
    nome: "Fundação Casa Grande – Memorial do Homem Kariri",
    descricao: "Fundação cultural e memorial dedicado à história do povo Kariri, em Nova Olinda.",
    cidade: "Nova Olinda",
    endereco: "Rua São Tomé, 176 - Terreiro Duro",
    palavrasChave: ["kariri", "memorial", "fundação casa grande", "arqueologia"],
    contato: "(88) 3546-1333",
    fonteDados: "CNN Brasil (horário 9h às 17h; dias da semana não informados)",
    categoriaIds: [cat["Memorial"].id],
    tipo: "Memorial e fundação cultural",
    horarios: todosOsDias("09:00", "17:00"),
    imagens: fotos("casagrande"),
  });

  // ---------- 5. Memorial Padre Cícero ----------
  // Fonte: O Povo (Praça do Cinquentenário, s/n); Diário do Nordeste relata obras de reforma
  // iniciadas em dez/2022 e paradas → cadastro INATIVO (ST03).
  const memorial = EquipamentoCultural.create({
    nome: "Memorial Padre Cícero",
    descricao: "Memorial dedicado ao Padre Cícero. Segundo o Diário do Nordeste, está em reforma iniciada em dezembro de 2022.",
    cidade: "Juazeiro do Norte",
    endereco: "Praça do Cinquentenário, s/n",
    palavrasChave: ["padre cícero", "memorial", "acervo"],
    fonteDados: "O Povo; Diário do Nordeste (situação da reforma)",
    categoriaIds: [cat["Memorial"].id],
    tipo: "Memorial",
    imagens: fotos("memorial"),
  });
  memorial.inactivate();

  // ---------- Atrações ----------
  Atracao.create(museu.id, {
    titulo: "Exposição de fósseis da Chapada do Araripe",
    descricao: "Acervo de cerca de 300 fósseis, entre eles pterossauros e dinossauros da Bacia do Araripe.",
    horariosVisitacao: "Terça a sábado, 9h às 16h; domingo, 9h às 14h",
    localizacao: "Salas de exposição do museu",
    contato: "(88) 3545-1206",
  });
  Atracao.create(museu.id, {
    titulo: "Exposição interativa (2025)",
    descricao: "Exposição de ciência e interatividade inaugurada em abril de 2025, segundo O Povo.",
    horariosVisitacao: "Terça a sábado, 9h às 16h; domingo, 9h às 14h",
    localizacao: "Museu de Paleontologia",
    contato: "(88) 3545-1206",
  });
  Atracao.create(horto.id, {
    titulo: "Museu do Horto",
    descricao: "Pequeno museu junto à estátua do Padre Cícero, na Colina do Horto.",
    horariosVisitacao: "Diariamente, 6h às 19h (horário do Horto)",
    localizacao: "Colina do Horto, ao lado da estátua",
    // sem contato na fonte → PENDENTE (A1 do UC-039)
  });

  // ---------- Estabelecimentos gastronômicos ----------
  // Fonte: Wanderlog (agregador), consultado em 30/11/2026. Sem verificação própria:
  // dataUltimaVerificacao vazia → o perfil mostra o alerta de procedência.
  const fonteWanderlog = "Wanderlog (agregador de viagens), consultado em 30/11/2026";
  const pratos = fotos("pratos", { ilustrativas: true, limite: 8 });

  const coisasDoSertao = EstabelecimentoGastronomico.create({
    nome: "Restaurante Coisas do Sertão",
    descricao: "Restaurante de comida nordestina com 42 opções típicas da região, servidas em self-service.",
    cidade: "Juazeiro do Norte",
    endereco: "Av. Padre Cícero, 3018 - Triângulo, CEP 63022-010",
    palavrasChave: ["comida regional", "self-service", "baião de dois", "almoço", "sertão"],
    contato: "(88) 3571-7676",
    fonteDados: fonteWanderlog,
    categoriaIds: [cat["Comida regional"].id],
    administradorId: admGastronomia.id,
    cardapio: "Comida regional em self-service (42 opções típicas)",
    faixaPrecos: "Preço acessível (segundo o Wanderlog)",
    formatoAtendimento: "SELF_SERVICE",
    horarios: [
      { diaSemana: 0, abertura: "11:00", fechamento: "15:00" },
      ...[1, 2, 3, 4, 5, 6].flatMap((diaSemana) => [
        { diaSemana, abertura: "11:00", fechamento: "15:00" },
        { diaSemana, abertura: "18:00", fechamento: "22:00" },
      ]),
    ],
    imagens: [pratos[0], pratos[2], pratos[4]],
  });

  // Sem horário na fonte → PENDENTE.
  EstabelecimentoGastronomico.create({
    nome: "Budega Cariri",
    descricao: "Bar e restaurante com petiscos e pratos da cozinha nordestina tradicional, com música ao vivo.",
    cidade: "Juazeiro do Norte",
    endereco: "Av. Plácido Aderaldo Castelo, 552 - Lagoa Seca, CEP 63040-540",
    palavrasChave: ["petiscos", "comida nordestina", "música ao vivo", "bar"],
    contato: "(88) 3571-4476",
    fonteDados: fonteWanderlog,
    categoriaIds: [cat["Bar e restaurante"].id],
    administradorId: admGastronomia.id,
    cardapio: "Petiscos e pratos nordestinos",
    imagens: [pratos[1], pratos[5], pratos[6]],
  });

  EstabelecimentoGastronomico.create({
    nome: "Churrascaria Mão de Vaca",
    descricao: "Churrascaria com variedade de pratos típicos nordestinos e sobremesas.",
    cidade: "Juazeiro do Norte",
    endereco: "R. Rui Barbosa, 25 - Santa Tereza, CEP 63050-380",
    palavrasChave: ["churrasco", "comida nordestina", "sobremesas"],
    contato: "(88) 3512-1704",
    fonteDados: `${fonteWanderlog}; Em Juazeiro do Norte, "Os melhores restaurantes de Juazeiro do Norte" (11/12/2024)`,
    categoriaIds: [cat["Churrascaria"].id],
    administradorId: admGastronomia.id,
    cardapio: "Pratos típicos e carnes feitas na brasa, com guarnições",
    // A fonte não cita a terça-feira; a faixa de preços e o formato de atendimento não foram encontrados → PENDENTE.
    horarios: [
      { diaSemana: 0, abertura: "11:00", fechamento: "15:00" },
      { diaSemana: 1, abertura: "11:00", fechamento: "15:00" },
      ...[3, 4, 5].flatMap((diaSemana) => [
        { diaSemana, abertura: "11:00", fechamento: "15:00" },
        { diaSemana, abertura: "18:00", fechamento: "23:00" },
      ]),
      { diaSemana: 6, abertura: "11:00", fechamento: "23:00" },
    ],
    imagens: [pratos[3], pratos[7], pratos[2]],
  });

  // ---------- Restaurantes REAIS acrescentados para a demonstração ----------
  // Fontes: guia "Em Juazeiro do Norte" (11/12/2024), Tripadvisor e Wanderlog
  // (consultados em 01/12/2026). Fotos ilustrativas de pratos típicos (foto_real = false).
  const fonteGuiaJuazeiro = 'Em Juazeiro do Norte, "Os melhores restaurantes de Juazeiro do Norte" (11/12/2024)';

  // 9. Tripadvisor: "Table Service", Brazilian/Barbecue, $$ - $$$.
  EstabelecimentoGastronomico.create({
    nome: "Restaurante Central da Picanha",
    descricao: "Restaurante de carnes conhecido pela picanha e pela carne de sol, no bairro Lagoa Seca.",
    cidade: "Juazeiro do Norte",
    endereco: "Av. Plácido Aderaldo Castelo, 180 - Lagoa Seca, CEP 63040-540",
    palavrasChave: ["picanha", "carne de sol", "churrasco", "carnes"],
    contato: "(88) 3571-8912",
    fonteDados: `${fonteGuiaJuazeiro}; Tripadvisor e Trip.com (consultados em 01/12/2026)`,
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Churrascaria"].id],
    administradorId: admGastronomia.id,
    cardapio: "Carnes: picanha, carne de sol e outros cortes na brasa",
    faixaPrecos: "$$ - $$$ (Tripadvisor)",
    formatoAtendimento: "MESA_COM_GARCOM",
    // Fechado às segundas (guia de 2024).
    horarios: [0, 2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, abertura: "11:00", fechamento: "23:00" })),
    imagens: [pratos[3], pratos[6], pratos[1]],
  });

  // 10. Guia: pizzas e pratos à la carte; Tripadvisor: "Table Service", Italian/Pizza, $$ - $$$.
  EstabelecimentoGastronomico.create({
    nome: "Flambeé Cariri",
    descricao: "Pizzaria e restaurante italiano com pratos à la carte, aberto à noite.",
    cidade: "Juazeiro do Norte",
    endereco: "Av. Plácido Aderaldo Castelo, 552 A - Lagoa Seca",
    palavrasChave: ["pizza", "massas", "italiana", "jantar"],
    fonteDados: `${fonteGuiaJuazeiro}; Tripadvisor (consultado em 01/12/2026)`,
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Pizzaria"].id],
    administradorId: admGastronomia.id,
    cardapio: "Pizzas e pratos à la carte da cozinha italiana",
    faixaPrecos: "$$ - $$$ (Tripadvisor)",
    formatoAtendimento: "MESA_COM_GARCOM",
    // Fechado às segundas (guia de 2024).
    horarios: [0, 2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, abertura: "18:00", fechamento: "23:00" })),
    imagens: [pratos[0], pratos[5], pratos[7]],
  });

  // 11. Sem administrador vinculado (administra 0..1): mostra o local que nasce sem vínculo.
  // Nenhuma fonte informa o formato de atendimento → PENDENTE (RN-068).
  EstabelecimentoGastronomico.create({
    nome: "Sirigado do Pedro",
    descricao:
      "Restaurante de frutos do mar (peixes, camarões, lulas e polvo), com carnes grelhadas e pratos regionais. " +
      "4,7 no Google com mais de 2 mil avaliações.",
    cidade: "Juazeiro do Norte",
    endereco: "Rua Arnóbio Barcelar Caneca, 820 - Lagoa Seca, CEP 63040-270",
    palavrasChave: ["frutos do mar", "peixe", "camarão", "grelhados", "comida regional"],
    contato: "(88) 3571-2662",
    fonteDados: `Wanderlog e Tripadvisor (consultados em 01/12/2026); ${fonteGuiaJuazeiro}`,
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Frutos do mar"].id],
    cardapio: "Frutos do mar, carnes grelhadas e pratos regionais",
    faixaPrecos: "$$ - $$$ (Tripadvisor)",
    // Horários do Wanderlog (diferem do guia de 2024).
    horarios: [
      { diaSemana: 0, abertura: "11:00", fechamento: "15:00" },
      ...[1, 2, 3].map((diaSemana) => ({ diaSemana, abertura: "11:00", fechamento: "22:30" })),
      { diaSemana: 4, abertura: "11:00", fechamento: "23:00" },
      ...[5, 6].map((diaSemana) => ({ diaSemana, abertura: "11:00", fechamento: "23:30" })),
    ],
    imagens: [pratos[4], pratos[2], pratos[6]],
  });

  // 12. Centro Cultural do Cariri: sede do Festival Unaé. Sem fotos livres → PENDENTE (RN-014).
  // Fontes: O Povo (endereço, 2024); agenda Leia Sempre Brasil (horários de 2026).
  const centroCultural = EquipamentoCultural.create({
    nome: "Centro Cultural do Cariri Sérvulo Esmeraldo",
    descricao:
      "Equipamento cultural do Governo do Ceará com teatro, cinema, biblioteca, planetário e galerias de arte. " +
      "Inaugurado em 2022, homenageia o artista cratense Sérvulo Esmeraldo.",
    cidade: "Crato",
    endereco: "Av. Joaquim Pinheiro Bezerra de Menezes, 1 - Gizélia Pinheiro (Batateiras)",
    palavrasChave: ["centro cultural", "teatro", "cinema", "planetário", "exposições"],
    fonteDados: "O Povo (2024); Leia Sempre Brasil, agenda cultural (2026)",
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Centro cultural"].id],
    tipo: "Centro cultural",
    horarios: [
      ...[3, 4, 5].map((diaSemana) => ({ diaSemana, abertura: "15:00", fechamento: "20:00" })),
      { diaSemana: 6, abertura: "08:00", fechamento: "20:00" },
    ],
  });

  // ---------- Crato, Juazeiro e Barbalha: locais acrescentados em 01/12/2026 ----------
  // Mesmo critério dos demais: dado só com fonte; o que falta deixa o local PENDENTE (RN-068).

  // 13. Fonte: site oficial (balneariodocaldas.com.br) e Buser (4,6 no Google), consultados em 01/12/2026.
  EquipamentoCultural.create({
    nome: "Balneário do Caldas",
    descricao:
      "Balneário de águas minerais a 26 °C, aberto em 1975 no distrito do Caldas, ao pé da Chapada do Araripe. " +
      "Tem três bicas históricas (desde 1869), piscinas de água corrente, piscina infantil com escorregador, " +
      "jardins com redes e seis churrascarias de comida típica.",
    cidade: "Barbalha",
    endereco: "Estância Mineral do Caldas, 80 - Distrito do Caldas, CEP 63180-000",
    palavrasChave: ["balneário", "caldas", "piscina", "água mineral", "chapada do araripe", "lazer"],
    contato: "(88) 98173-3502 (WhatsApp)",
    regrasDoLocal: "Pode levar comida; bebida alcoólica e garrafas de vidro trazidas de fora não são permitidas.",
    fonteDados: "Site oficial do Balneário do Caldas; Buser (consultados em 01/12/2026)",
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Lazer e natureza"].id, cat["Família"].id],
    tipo: "Balneário",
    valorEntrada: 20,
    servicosDisponiveis: "Meia-entrada R$ 10; crianças até 7 anos não pagam. Churrascarias, lanches e hospedagem.",
    horarios: todosOsDias("08:00", "17:00"),
    imagens: fotos("caldas"),
  });

  // 14. Fonte: Diário do Nordeste (12/11/2021, inauguração). Sem dado mais recente nem foto livre → PENDENTE.
  EquipamentoCultural.create({
    nome: "Complexo Mirante do Caldas (teleférico)",
    descricao:
      "Teleférico que liga a Vila do Caldas ao Mirante do Cruzeiro, com vista do Vale do Rio Salamanca, da " +
      "Chapada do Araripe e do centro histórico de Barbalha. O complexo tem centro de educação ambiental, " +
      "borboletário, loja e cafeteria. Visitas de cerca de 50 minutos, com agendamento.",
    cidade: "Barbalha",
    endereco: "Vila do Caldas - Distrito do Caldas, CEP 63180-000",
    palavrasChave: ["mirante", "teleférico", "caldas", "chapada do araripe", "borboletário"],
    regrasDoLocal: "Visitas com agendamento pelo site do complexo (mirante.sema.ce.gov.br), segundo a reportagem de 2021.",
    fonteDados: "Diário do Nordeste, reportagem de inauguração (12/11/2021); horários podem ter mudado",
    dataUltimaVerificacao: "2021-11-12",
    categoriaIds: [cat["Lazer e natureza"].id],
    tipo: "Mirante e teleférico",
    // Saídas às 9h, 10h, 11h, 14h, 15h e 16h, de quarta a domingo (2021).
    horarios: [0, 3, 4, 5, 6].flatMap((diaSemana) => [
      { diaSemana, abertura: "09:00", fechamento: "12:00" },
      { diaSemana, abertura: "14:00", fechamento: "17:00" },
    ]),
  });

  // 15. Fonte: site oficial (arajarapark.com.br), consultado em 01/12/2026. Só 2 fotos livres → PENDENTE (RN-014).
  EquipamentoCultural.create({
    nome: "Arajara Park",
    descricao:
      "Parque aquático no sopé da Chapada do Araripe, dentro de uma reserva particular (RPPN). Tem piscinas, " +
      "toboáguas, tirolesa, arvorismo, redário, pesque e pague, restaurantes e tapiocaria.",
    cidade: "Barbalha",
    endereco: "Sítios Farias e Santo Antônio, s/n - Distrito de Arajara, CEP 63180-000",
    palavrasChave: ["parque aquático", "arajara", "toboágua", "tirolesa", "família", "lazer"],
    contato: "(88) 3532-3232",
    fonteDados: "Site oficial do Arajara Park (consultado em 01/12/2026; preços sujeitos a alteração)",
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Lazer e natureza"].id, cat["Família"].id],
    tipo: "Parque aquático",
    valorEntrada: 89.9,
    servicosDisponiveis: "Infantil R$ 44,90 na bilheteria; meia-entrada só na bilheteria; preços online variam por data.",
    // Sábados, domingos e feriados nacionais, das 9h às 17h.
    horarios: [0, 6].map((diaSemana) => ({ diaSemana, abertura: "09:00", fechamento: "17:00" })),
    imagens: fotos("arajara"),
  });

  // 16. Fontes: Diário do Nordeste (horário 6h às 17h, entrada gratuita, 21 mil visitantes em 2022).
  EquipamentoCultural.create({
    nome: "Parque Estadual Sítio Fundão",
    descricao:
      "Unidade de conservação estadual criada em 2008 e administrada pela Semace, com trilhas na mata, cânion e " +
      "ruínas históricas, como a casa de taipa e o engenho. Recebeu cerca de 21 mil visitantes em 2022.",
    cidade: "Crato",
    endereco: "Rua José Franca Alencar, s/n - Seminário",
    palavrasChave: ["trilha", "parque estadual", "natureza", "cânion", "ruínas", "semace"],
    contato: "(88) 3102-1288 (Semace Cariri)",
    fonteDados: "Diário do Nordeste (reportagens sobre o parque e a Trilha dos Sentidos)",
    categoriaIds: [cat["Lazer e natureza"].id],
    tipo: "Parque estadual",
    valorEntrada: 0,
    horarios: todosOsDias("06:00", "17:00"),
    imagens: fotos("fundao"),
  });

  // 17. Fontes: GCatholic (ano de 1768, Diocese do Crato). Sem rua nem horário nas fontes → PENDENTE.
  EquipamentoCultural.create({
    nome: "Catedral Nossa Senhora da Penha (Sé do Crato)",
    descricao:
      "Catedral da Diocese do Crato, no centro da cidade. Começou como uma pequena capela por volta de 1740; " +
      "o registro diocesano data a igreja de 1768.",
    cidade: "Crato",
    palavrasChave: ["catedral", "sé", "igreja", "nossa senhora da penha", "religioso"],
    fonteDados: "GCatholic (Diocese do Crato); artigo acadêmico da Revista ANAP Brasil",
    categoriaIds: [cat["Igreja"].id],
    tipo: "Igreja (catedral)",
    imagens: fotos("catedralcrato"),
  });

  // 18. Fonte: Buser (endereço, telefone, horário, 4,8 no Google). Só 2 fotos livres → PENDENTE (RN-014).
  EquipamentoCultural.create({
    nome: "Basílica Santuário Nossa Senhora das Dores",
    descricao:
      "Basílica menor e santuário da padroeira de Juazeiro do Norte, centro das romarias de Nossa Senhora das Dores " +
      "em setembro, que reúnem cerca de 300 mil devotos.",
    cidade: "Juazeiro do Norte",
    endereco: "R. Padre Cícero, 147 - Centro, CEP 63010-020",
    palavrasChave: ["basílica", "nossa senhora das dores", "romaria", "padre cícero", "igreja"],
    contato: "(88) 3572-3850",
    fonteDados: "Buser (consultado em 01/12/2026); O Povo (romaria de 2026)",
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Igreja"].id, cat["Festa religiosa"].id],
    tipo: "Igreja (basílica)",
    horarios: [
      ...[1, 2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, abertura: "05:00", fechamento: "21:00" })),
      { diaSemana: 0, abertura: "04:00", fechamento: "21:00" },
    ],
    imagens: fotos("basilica"),
  });

  // 19. Fontes: Wanderlog (endereço, telefone, horários; 4,5 no Google) e No Cariri Tem (30/03/2022: rodízio, preços).
  EstabelecimentoGastronomico.create({
    nome: "Top Grill Steakhouse",
    descricao:
      "Churrascaria de rodízio com mais de 20 cortes de carne bovina, suína e de cordeiro, sushi, saladas e " +
      "pratos quentes, no almoço e no jantar.",
    cidade: "Juazeiro do Norte",
    endereco: "Av. Leão Sampaio, 1590 - Lagoa Seca, CEP 63040-000",
    palavrasChave: ["churrasco", "rodízio", "picanha", "sushi", "carnes"],
    contato: "(88) 2155-0742",
    fonteDados: "Wanderlog (consultado em 01/12/2026); No Cariri Tem (30/03/2022, preços da inauguração)",
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Churrascaria"].id],
    administradorId: admGastronomia.id,
    cardapio: "Rodízio de carnes (bovina, suína e cordeiro), sushi, saladas e 15 pratos quentes",
    faixaPrecos: "R$ 49,90 a R$ 69,90 por pessoa (preços de 2022)",
    formatoAtendimento: "RODIZIO",
    horarios: [
      ...[0, 1].flatMap((diaSemana) => [
        { diaSemana, abertura: "11:30", fechamento: "17:00" },
        { diaSemana, abertura: "18:00", fechamento: "23:00" },
      ]),
      ...[2, 3, 4, 5, 6].flatMap((diaSemana) => [
        { diaSemana, abertura: "11:00", fechamento: "17:00" },
        { diaSemana, abertura: "18:00", fechamento: "23:00" },
      ]),
    ],
    imagens: [pratos[3], pratos[1], pratos[7]],
  });

  // 20. Fontes: Restaurant Guru (horário, preço) e cardapio.menu (descrição; horário diverge: 9h às 22h).
  EstabelecimentoGastronomico.create({
    nome: "Point do Papai",
    descricao:
      "Restaurante rústico, com mesas sob as árvores, conhecido pelo peixe frito e pelo carneiro. " +
      "4,5 no cardapio.menu com 379 avaliações.",
    cidade: "Barbalha",
    endereco: "Rua T1, 86 - CEP 63180-000",
    palavrasChave: ["carneiro", "peixe frito", "comida regional", "ao ar livre", "cerveja"],
    contato: "(88) 99869-6900",
    fonteDados: "Restaurant Guru e cardapio.menu (consultados em 01/12/2026; horários divergem entre as fontes)",
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Comida regional"].id],
    administradorId: admGastronomia.id,
    cardapio: "Peixe frito, carneiro e pratos regionais à la carte",
    faixaPrecos: "R$ 20 a R$ 80 por pessoa (Restaurant Guru)",
    formatoAtendimento: "MESA_COM_GARCOM",
    // Fechado às terças (Restaurant Guru).
    horarios: [
      ...[0, 1].map((diaSemana) => ({ diaSemana, abertura: "10:00", fechamento: "22:00" })),
      ...[3, 4, 5, 6].map((diaSemana) => ({ diaSemana, abertura: "10:00", fechamento: "22:30" })),
    ],
    imagens: [pratos[2], pratos[4], pratos[5]],
  });

  // 21. Fontes: Tripadvisor, Facebook e Instagram do restaurante. Sem número na avenida nem faixa de preços → PENDENTE.
  EstabelecimentoGastronomico.create({
    nome: "Caktus Restaurante",
    descricao: "Restaurante de rodízio com sushi, pizzas e massas, no almoço e no jantar. 4,3 no Restaurant Guru.",
    cidade: "Juazeiro do Norte",
    endereco: "Av. Gov. Plácido Aderaldo Castelo - Lagoa Seca",
    palavrasChave: ["rodízio", "sushi", "pizza", "massas", "jantar"],
    contato: "(88) 2156-9579",
    fonteDados: "Tripadvisor, Facebook e Instagram do restaurante (consultados em 01/12/2026; telefones divergem)",
    categoriaIds: [cat["Bar e restaurante"].id],
    cardapio: "Rodízio de sushi, pizzas e massas",
    formatoAtendimento: "RODIZIO",
    horarios: todosOsDias("11:00", "15:30").flatMap((h) => [h, { ...h, abertura: "18:00", fechamento: "23:30" }]),
    imagens: [pratos[0], pratos[6], pratos[3]],
  });

  // 22. Fontes: Wanderlog e cardapio.menu. Horários das fontes parecem errados (10h às 11h) e o CNPJ
  // aparece como baixado na Econodata → PENDENTE, sem faixa de preços nem formato de atendimento.
  EstabelecimentoGastronomico.create({
    nome: "Ponto do Peixe",
    descricao: "Peixaria conhecida pelo peixe assado na brasa. 4,5 no Google com 37 avaliações.",
    cidade: "Juazeiro do Norte",
    endereco: "R. Francisca Paula Bezerra, 2 - Pirajá, CEP 63030-190",
    palavrasChave: ["peixe", "peixe na brasa", "frutos do mar", "petiscos"],
    contato: "(88) 98832-8136",
    fonteDados: "Wanderlog e cardapio.menu (consultados em 01/12/2026); situação cadastral incerta (Econodata)",
    categoriaIds: [cat["Frutos do mar"].id],
    cardapio: "Peixe na brasa",
    imagens: [pratos[4], pratos[1], pratos[2]],
  });

  // ---------- Ofertas de DEMONSTRAÇÃO (UC-044) ----------
  const aviso = " (Oferta fictícia, só para demonstração do TP1.)";
  Oferta.create(coisasDoSertao.id, {
    titulo: "Almoço regional no self-service",
    descricao: "Exemplo de divulgação do almoço com pratos típicos do sertão." + aviso,
    responsavel: "Gestão gastronômica (conta de teste)",
    inicioValidade: diasAPartirDeHoje(-10),
    fimValidade: diasAPartirDeHoje(30),
  });
  Oferta.create(coisasDoSertao.id, {
    titulo: "Semana do baião de dois",
    descricao: "Exemplo de oferta pendente: falta informar o responsável." + aviso,
    inicioValidade: diasAPartirDeHoje(5),
    fimValidade: diasAPartirDeHoje(20),
  });
  const vencida = Oferta.create(coisasDoSertao.id, {
    titulo: "Jantar de São João",
    descricao: "Exemplo de oferta com validade encerrada (RN-073)." + aviso,
    responsavel: "Gestão gastronômica (conta de teste)",
    inicioValidade: diasAPartirDeHoje(-60),
    fimValidade: diasAPartirDeHoje(30),
  });
  database.run("UPDATE ofertas SET fim_validade = ? WHERE id = ?", [diasAPartirDeHoje(-5), vencida.id]);
  Oferta.expireOverdue(new Date());

  // ---------- Eventos REAIS (UC-090, UC-009, ST04) ----------
  // Datas, horários e locais das fontes citadas em fonteDados. Quando a fonte não
  // informa o término, o evento vai até 23h59 do dia e a descrição diz isso.
  const semTermino = " Horário de término não informado pela fonte.";
  const fonteFooba = (data) => `Fooba Cultura, agenda do Cariri (${data})`;
  const casaGrande = AbcLocal.findOneById(4);

  // Já terminados: arquivados na primeira consulta (RN-084).
  cadastrarEventoReal({
    nome: "Festival Unaé – Sonhar o Futuro (2ª edição)",
    descricao:
      "Festival com três palcos, exposições, oficinas, slam, feira criativa e vídeo mapping, com intérprete de Libras. " +
      "Shows de BaianaSystem, Gaby Amarantos, Jaloo e Banda Cabaçal dos Irmãos Aniceto, entre outros. " +
      "Entrada solidária: 1 kg de alimento não perecível.",
    cidade: "Crato",
    palavrasChave: ["festival", "música", "baianasystem", "gaby amarantos", "unaé"],
    fonteDados: `${fonteFooba("27/11/2026")}; O Povo`,
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Música"].id],
    inicio: emFortaleza("2026-11-27T16:00"),
    fim: emFortaleza("2026-11-30T02:30"),
    programacaoMusical: "Palco Mestre Azul, das 20h às 1h20 nos três dias",
    localSedeId: centroCultural.id,
  });

  cadastrarEventoReal({
    nome: "Abertura do Natal de Fé 2026",
    descricao:
      "Apresentação da Sagrada Família, bênção religiosa, chegada do Papai Noel, espetáculo da Companhia Traquejo " +
      "e Banda de Música Padre Cícero. Aberto ao público." + semTermino,
    cidade: "Juazeiro do Norte",
    endereco: "Praça Padre Cícero, Centro",
    palavrasChave: ["natal", "natal de fé", "padre cícero"],
    fonteDados: fonteFooba("27/11/2026"),
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Festa religiosa"].id],
    inicio: emFortaleza("2026-11-29T19:00"),
    fim: emFortaleza("2026-11-29T23:59"),
  });

  // Circuito do filme "Zona de Erosão": duas sessões em locais do catálogo (agenda da sede, UC-009).
  const zonaDeErosao = (extra) =>
    cadastrarEventoReal({
      descricao:
        "Longa de Rafael Vilarouca que mistura documentário e ficção sobre a extração da Pedra Cariri, entre Santana do " +
        "Cariri e Nova Olinda. Conversa com o diretor e a produtora executiva após a sessão." + semTermino,
      palavrasChave: ["cinema", "zona de erosão", "pedra cariri", "fósseis"],
      fonteDados: fonteFooba("01/12/2026"),
      dataUltimaVerificacao: "2026-12-01",
      categoriaIds: [cat["Cinema"].id],
      ...extra,
    });
  zonaDeErosao({
    nome: "Zona de Erosão – sessão no Museu de Paleontologia",
    cidade: "Santana do Cariri",
    inicio: emFortaleza("2026-12-01T15:00"),
    fim: emFortaleza("2026-12-01T23:59"),
    localSedeId: museu.id,
  });
  // Sede PENDENTE (Casa Grande sem 3 fotos reais) → o evento fica PENDENTE (UC-009 E1).
  zonaDeErosao({
    nome: "Zona de Erosão – sessão na Fundação Casa Grande",
    cidade: "Nova Olinda",
    inicio: emFortaleza("2026-12-01T19:30"),
    fim: emFortaleza("2026-12-01T23:59"),
    localSedeId: casaGrande.id,
  });
  zonaDeErosao({
    nome: "Zona de Erosão – sessão no Centro de Artes da URCA",
    cidade: "Crato",
    endereco: "Centro de Artes Reitora Maria Violeta Arraes de Alencar Gervaiseau (Cartes/URCA), Av. Padre Cícero, 1348 - São Miguel",
    inicio: emFortaleza("2026-12-08T09:00"),
    fim: emFortaleza("2026-12-08T23:59"),
  });
  zonaDeErosao({
    nome: "Zona de Erosão – sessão na UFCA",
    cidade: "Juazeiro do Norte",
    endereco: "Auditório Beata Maria de Araújo, UFCA, Av. Ten. Raimundo Rocha, 1639 - Cidade Universitária",
    inicio: emFortaleza("2026-12-09T13:30"),
    fim: emFortaleza("2026-12-09T23:59"),
  });

  cadastrarEventoReal({
    nome: "5º Carrapato Rock, Jazz & Blues",
    descricao: "Festival de rock, jazz e blues na Comunidade do Carrapato, com show da banda Aquarela da Mãe Sombria." + semTermino,
    cidade: "Crato",
    endereco: "Comunidade do Carrapato",
    palavrasChave: ["rock", "jazz", "blues", "festival"],
    fonteDados: `${fonteFooba("27/11/2026")}; Leia Sempre Brasil, agenda cultural (13/11/2026)`,
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Música"].id],
    inicio: emFortaleza("2026-12-04T18:00"),
    fim: emFortaleza("2026-12-04T23:59"),
  });

  cadastrarEventoReal({
    nome: "JuaRock Fest (13ª edição)",
    descricao: "Festival de rock em Juazeiro do Norte. Entrada gratuita." + semTermino,
    cidade: "Juazeiro do Norte",
    endereco: "Alameda Juazeiro",
    palavrasChave: ["rock", "festival", "juarock"],
    fonteDados: fonteFooba("27/11/2026"),
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Música"].id],
    inicio: emFortaleza("2026-12-05T19:00"),
    fim: emFortaleza("2026-12-05T23:59"),
  });

  // Datas fixadas no calendário oficial do Ceará; a programação de 2027 ainda não foi publicada.
  cadastrarEventoReal({
    nome: "Romaria de Nossa Senhora das Candeias",
    descricao:
      "Romaria com missas, bênção das velas e a procissão luminosa pelas ruas do Centro na noite de 2 de fevereiro. " +
      "A programação de 2027 é divulgada pela Basílica de Nossa Senhora das Dores perto da data.",
    cidade: "Juazeiro do Norte",
    endereco: "Basílica de Nossa Senhora das Dores e ruas do Centro",
    palavrasChave: ["romaria", "candeias", "procissão", "padre cícero", "fé"],
    fonteDados: "Prefeitura de Juazeiro do Norte; ACI Digital; lei estadual de datas das romarias",
    dataUltimaVerificacao: "2026-12-01",
    categoriaIds: [cat["Festa religiosa"].id],
    inicio: emFortaleza("2027-01-29T00:00"),
    fim: emFortaleza("2027-02-02T23:59"),
  });
}
