// Dados de exemplo para a demonstração. Os locais são FICTÍCIOS: nomes,
// contatos e CNPJs foram inventados para o TP1 e não representam
// estabelecimentos reais do Cariri.
//
// Contas de teste (senha de todas: a constante SENHA_TESTE abaixo):
//   plataforma@cariri.test    AdministradorPlataforma
//   memorial@cariri.test      AdministradorEquipamento   → Memorial da Rabeca
//   casa@cariri.test          AdministradorEquipamento   → Casa de Cultura Pedra Grande
//   sabores@cariri.test       AdministradorEstabelecimento → 3 estabelecimentos
//   inativo@cariri.test       conta inativa (UC-038 E2)
//   semvinculo@cariri.test    sem local vinculado (UC-038 E3)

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

function diasAPartirDeHoje(dias) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return dataIso(d);
}

const semana = (abertura, fechamento, dias = [1, 2, 3, 4, 5, 6]) =>
  dias.map((diaSemana) => ({ diaSemana, abertura, fechamento }));

const fotos = (seed) =>
  [1, 2, 3].map((n) => ({ url: `https://picsum.photos/seed/${seed}-${n}/800/500`, legenda: `Foto ${n}` }));

export async function seed() {
  // ---------- Categorias (RN-004) ----------
  const cat = {};
  for (const nome of ["Museu", "Centro cultural", "Teatro", "Restaurante", "Comida regional", "Café", "Festa"]) {
    cat[nome] = Categoria.create({ nome });
  }
  Categoria.create({ nome: "Balada", aprovada: false }); // fora da taxonomia aprovada (UC-069 E1)

  // ---------- Administradores ----------
  const novo = (tipoAdmin, nome, email, ativo = true) =>
    AbcAdministrador.create({ tipoAdmin, nome, email, senha: SENHA_TESTE, ativo });

  await novo("AdministradorPlataforma", "Equipe Cariri Cultural", "plataforma@cariri.test");
  const admMemorial = await novo("AdministradorEquipamento", "Joana Ribeiro", "memorial@cariri.test");
  const admCasa = await novo("AdministradorEquipamento", "Pedro Alencar", "casa@cariri.test");
  const admSabores = await novo("AdministradorEstabelecimento", "Grupo Sabores do Cariri", "sabores@cariri.test");
  await novo("AdministradorEquipamento", "Conta Desativada", "inativo@cariri.test", false);
  await novo("AdministradorEquipamento", "Conta Sem Vínculo", "semvinculo@cariri.test");

  const verificadoEm = diasAPartirDeHoje(-20);
  const hoje = new Date();

  // ---------- Equipamentos culturais ----------
  const memorial = EquipamentoCultural.create({
    nome: "Memorial da Rabeca",
    descricao: "Acervo de instrumentos e registros de mestres da cultura popular do Cariri.",
    cidade: "Juazeiro do Norte",
    endereco: "Rua das Violas, 120 - Centro",
    palavrasChave: ["rabeca", "música", "cultura popular", "acervo"],
    contato: "(88) 90000-0001",
    acessibilidade: "Rampa na entrada e banheiro adaptado.",
    adequacaoInfantil: "Livre para todas as idades.",
    informacoesSeguranca: "Área central e movimentada durante o dia.",
    regrasDoLocal: "Proibido fotografar com flash.",
    fonteDados: "Informado pela administração do local",
    dataUltimaVerificacao: verificadoEm,
    categoriaId: cat["Museu"].id,
    administradorId: admMemorial.id,
    tipo: "Museu",
    valorEntrada: 0,
    servicosDisponiveis: "Visita guiada, loja de artesanato",
    horarios: [
      ...semana("09:00", "17:00"),
      // A1 do UC-006: hoje é "feriado" com horário especial reduzido.
      { data: dataIso(hoje), abertura: "13:00", fechamento: "15:00", excepcional: true },
    ],
    imagens: fotos("memorial"),
  });

  const casa = EquipamentoCultural.create({
    nome: "Casa de Cultura Pedra Grande",
    descricao: "Espaço de oficinas, exposições e apresentações de grupos da Chapada do Araripe.",
    cidade: "Crato",
    endereco: "Av. da Chapada, 45",
    palavrasChave: ["oficinas", "exposição", "chapada", "artesanato"],
    contato: "(88) 90000-0002",
    acessibilidade: "Acesso térreo.",
    adequacaoInfantil: "Oficinas infantis aos sábados.",
    informacoesSeguranca: "Estacionamento iluminado.",
    regrasDoLocal: "Entrada até 30 minutos antes do fechamento.",
    fonteDados: "Visita da equipe em campo",
    dataUltimaVerificacao: diasAPartirDeHoje(-400), // E2 do UC-006: procedência antiga
    categoriaId: cat["Centro cultural"].id,
    administradorId: admCasa.id,
    tipo: "Centro cultural",
    valorEntrada: 5,
    servicosDisponiveis: "Oficinas, biblioteca",
    horarios: semana("08:00", "18:00", [2, 3, 4, 5, 6]),
    imagens: fotos("casa"),
  });

  // Sem fotos e sem horários: fica PENDENTE e não aparece na busca (RN-014, RN-068).
  EquipamentoCultural.create({
    nome: "Teatro Serra Verde",
    descricao: "Teatro municipal em reforma.",
    cidade: "Barbalha",
    endereco: "Praça da Matriz, s/n",
    palavrasChave: ["teatro", "espetáculos"],
    contato: "(88) 90000-0003",
    fonteDados: "Prefeitura",
    categoriaId: cat["Teatro"].id,
    tipo: "Teatro",
  });

  // ---------- Atrações (UC-039) ----------
  Atracao.create(memorial.id, {
    titulo: "Exposição Mestres da Rabeca",
    descricao: "Instrumentos centenários e gravações em áudio de mestres rabequeiros.",
    horariosVisitacao: "Terça a sábado, 9h às 17h",
    localizacao: "Salão principal",
    valorIngresso: 0,
    acessibilidade: "Audiodescrição disponível",
    contato: "(88) 90000-0001",
  });
  Atracao.create(memorial.id, {
    titulo: "Oficina de construção de rabeca",
    descricao: "Oficina prática com artesão convidado.",
    // faltam horários, localização, contato e acessibilidade → PENDENTE (A1)
  });
  Atracao.create(casa.id, {
    titulo: "Mostra de xilogravura",
    descricao: "Obras de xilogravuristas da região.",
    horariosVisitacao: "Terça a sábado, 8h às 18h",
    localizacao: "Galeria 1",
    acessibilidade: "Acesso térreo",
    contato: "(88) 90000-0002",
  });

  // ---------- Estabelecimentos gastronômicos ----------
  const baseEstabelecimento = {
    acessibilidade: "Mesas no térreo.",
    adequacaoInfantil: "Cardápio infantil.",
    informacoesSeguranca: "Estacionamento próprio.",
    regrasDoLocal: "Aceita reservas por telefone.",
    fonteDados: "Informado pelo estabelecimento",
    dataUltimaVerificacao: verificadoEm,
    administradorId: admSabores.id,
    cardapio: "Baião de dois, carne de sol, paçoca, cuscuz",
    formatoAtendimento: "MESA_COM_GARCOM",
  };

  const sertao = EstabelecimentoGastronomico.create({
    ...baseEstabelecimento,
    nome: "Sabor do Sertão",
    descricao: "Comida regional caririense feita no fogão a lenha.",
    cidade: "Juazeiro do Norte",
    endereco: "Rua do Horto, 300",
    palavrasChave: ["baião", "carne de sol", "regional", "almoço"],
    contato: "(88) 90000-0101",
    cnpj: "00.000.000/0001-01",
    categoriaId: cat["Comida regional"].id,
    faixaPrecos: "R$ 30 a R$ 60",
    couvertArtistico: 10,
    horarios: semana("11:00", "22:00", [0, 2, 3, 4, 5, 6]),
    imagens: fotos("sertao"),
  });

  EstabelecimentoGastronomico.create({
    ...baseEstabelecimento,
    nome: "Café da Chapada",
    descricao: "Cafés especiais e tapiocas com vista para a Chapada do Araripe.",
    cidade: "Crato",
    endereco: "Estrada do Belmonte, km 3",
    palavrasChave: ["café", "tapioca", "chapada", "lanche"],
    contato: "(88) 90000-0102",
    cnpj: "00.000.000/0001-02",
    categoriaId: cat["Café"].id,
    faixaPrecos: "R$ 15 a R$ 40",
    formatoAtendimento: "BALCAO",
    horarios: semana("07:00", "19:00", [0, 1, 2, 3, 4, 5, 6]),
    imagens: fotos("cafe"),
  });

  const cantina = EstabelecimentoGastronomico.create({
    ...baseEstabelecimento,
    nome: "Cantina do Padim",
    descricao: "Restaurante self-service no centro.",
    cidade: "Juazeiro do Norte",
    endereco: "Rua São Pedro, 50",
    palavrasChave: ["self-service", "almoço"],
    contato: "(88) 90000-0103",
    cnpj: "00.000.000/0001-03",
    categoriaId: cat["Restaurante"].id,
    faixaPrecos: "R$ 20 a R$ 35",
    formatoAtendimento: "SELF_SERVICE",
    horarios: semana("11:00", "15:00"),
    imagens: fotos("cantina"),
  });
  cantina.inactivate(); // fechado para reforma: ofertas novas ficam PENDENTE (A1 do UC-044)

  // ---------- Ofertas (UC-044) ----------
  Oferta.create(sertao.id, {
    titulo: "Almoço com forró pé de serra",
    descricao: "Sexta e sábado, almoço com trio de forró ao vivo.",
    responsavel: "Gerência Sabor do Sertão",
    inicioValidade: diasAPartirDeHoje(-10),
    fimValidade: diasAPartirDeHoje(30),
  });
  Oferta.create(sertao.id, {
    titulo: "Festival do baião",
    descricao: "Rodízio de baião de dois com cinco receitas.",
    // falta o responsável → PENDENTE (A1)
    inicioValidade: diasAPartirDeHoje(5),
    fimValidade: diasAPartirDeHoje(20),
  });
  const vencida = Oferta.create(sertao.id, {
    titulo: "Promoção de inauguração",
    descricao: "10% de desconto no almoço.",
    responsavel: "Gerência Sabor do Sertão",
    inicioValidade: diasAPartirDeHoje(-60),
    fimValidade: diasAPartirDeHoje(30),
  });
  // Encerra a validade dessa oferta no passado: expireOverdue a leva para ARQUIVADO (RN-073).
  database.run("UPDATE ofertas SET fim_validade = ? WHERE id = ?", [diasAPartirDeHoje(-5), vencida.id]);
  Oferta.expireOverdue(new Date());

  // ---------- Evento (sedia: Memorial da Rabeca) ----------
  const inicioEvento = new Date();
  inicioEvento.setDate(inicioEvento.getDate() + 7);
  inicioEvento.setHours(19, 0, 0, 0);
  const fimEvento = new Date(inicioEvento.getTime() + 4 * 60 * 60 * 1000);
  Evento.create({
    nome: "Noite de Rabeca e Reisado",
    descricao: "Apresentação de grupos de reisado com rabequeiros convidados.",
    cidade: "Juazeiro do Norte",
    endereco: "Rua das Violas, 120 - Centro",
    palavrasChave: ["reisado", "rabeca", "festa", "música"],
    contato: "(88) 90000-0001",
    fonteDados: "Programação do Memorial",
    dataUltimaVerificacao: verificadoEm,
    categoriaId: cat["Festa"].id,
    inicio: inicioEvento.toISOString(),
    fim: fimEvento.toISOString(),
    programacaoMusical: "Mestre Zé da Rabeca, Reisado Santa Luzia",
    localSedeId: memorial.id,
    imagens: fotos("evento"),
  });
}
