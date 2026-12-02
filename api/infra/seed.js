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
// - As OFERTAS são fictícias, só para demonstrar o UC-044/045/046, e dizem isso
//   na própria descrição.
// - As contas de administrador são contas de teste (senha: SENHA_TESTE):
//   plataforma@cariri.test    AdministradorPlataforma
//   horto@cariri.test         AdministradorEquipamento    → Estátua do Padre Cícero (Horto)
//   museu@cariri.test         AdministradorEquipamento    → Museu de Paleontologia
//   gastronomia@cariri.test   AdministradorEstabelecimento → 3 restaurantes
//   inativo@cariri.test       conta inativa (UC-038 E2)
//   semvinculo@cariri.test    sem local vinculado (UC-038 A1)

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import database from "./database.js";
import {
  AbcAdministrador,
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

// Data e hora ISO a partir de hoje: diasEHora(3, 19) = daqui a 3 dias, às 19h.
function diasEHora(dias, hora) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(hora, 0, 0, 0);
  return d.toISOString();
}

const todosOsDias = (abertura, fechamento) =>
  [0, 1, 2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, abertura, fechamento }));

export async function seed() {
  // ---------- Categorias (RN-004) ----------
  const cat = {};
  for (const nome of ["Museu", "Monumento", "Memorial", "Centro cultural", "Comida regional", "Churrascaria", "Bar e restaurante", "Família", "Música", "Feira"]) {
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
    fonteDados: fonteWanderlog,
    categoriaIds: [cat["Churrascaria"].id],
    administradorId: admGastronomia.id,
    cardapio: "Churrasco e pratos típicos nordestinos",
    imagens: [pratos[3], pratos[7], pratos[2]],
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

  // ---------- Eventos de DEMONSTRAÇÃO (UC-090, UC-009, ST04) ----------
  const avisoEvento = " (Evento fictício, só para demonstração do TP1.)";
  const fonteEvento = "Evento fictício de demonstração (UC-090)";

  // Sediado em um restaurante: aparece na agenda do perfil dele (UC-009).
  Evento.create({
    nome: "Forró pé de serra no Coisas do Sertão",
    descricao: "Noite de forró com trio pé de serra durante o jantar." + avisoEvento,
    cidade: "Juazeiro do Norte",
    palavrasChave: ["forró", "música ao vivo", "pé de serra"],
    fonteDados: fonteEvento,
    categoriaIds: [cat["Música"].id],
    inicio: diasEHora(3, 19),
    fim: diasEHora(3, 23),
    programacaoMusical: "Trio pé de serra, das 19h às 23h",
    localSedeId: coisasDoSertao.id,
  });

  // Sem sede: acontece numa praça.
  Evento.create({
    nome: "Feira de Artesanato do Cariri",
    descricao: "Feira ao ar livre com artesãos da região: couro, xilogravura e cerâmica." + avisoEvento,
    cidade: "Juazeiro do Norte",
    endereco: "Praça Padre Cícero, Centro",
    palavrasChave: ["artesanato", "feira", "xilogravura"],
    fonteDados: fonteEvento,
    categoriaIds: [cat["Feira"].id, cat["Família"].id],
    inicio: diasEHora(10, 8),
    fim: diasEHora(12, 18),
  });

  // Sede inativa (Memorial): fica PENDENTE e fora da agenda (UC-009 E1).
  Evento.create({
    nome: "Sarau no Memorial",
    descricao: "Leitura de cordel e música." + avisoEvento,
    cidade: "Juazeiro do Norte",
    palavrasChave: ["cordel", "sarau"],
    fonteDados: fonteEvento,
    categoriaIds: [cat["Música"].id],
    inicio: diasEHora(5, 18),
    fim: diasEHora(5, 21),
    localSedeId: memorial.id,
  });

  // Já terminou: fica PUBLICADO aqui e é arquivado pelo middleware
  // controller.expireEventos na primeira leitura do catálogo (RN-084).
  const encerrado = Evento.create({
    nome: "Show de São João no Coisas do Sertão",
    descricao: "Exemplo de evento encerrado." + avisoEvento,
    cidade: "Juazeiro do Norte",
    palavrasChave: ["são joão", "quadrilha"],
    fonteDados: fonteEvento,
    categoriaIds: [cat["Música"].id],
    inicio: diasEHora(1, 19),
    fim: diasEHora(1, 23),
    localSedeId: coisasDoSertao.id,
  });
  database.run("UPDATE locais SET inicio = ?, fim = ? WHERE id = ?", [diasEHora(-20, 19), diasEHora(-20, 23), encerrado.id]);
}
