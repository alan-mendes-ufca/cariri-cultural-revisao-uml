import type { NomeIcone } from './componentes';

// Foto real da Chapada do Araripe (Wikimedia Commons), com crédito exigido pela licença.
export const IMAGEM_CAPA =
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/%C3%81rea_de_Prote%C3%A7%C3%A3o_Ambiental_Chapada_do_Araripe_por_Paulohenrique.fotografias_%2804%29.jpg/1280px-%C3%81rea_de_Prote%C3%A7%C3%A3o_Ambiental_Chapada_do_Araripe_por_Paulohenrique.fotografias_%2804%29.jpg';
export const CREDITO_CAPA = 'APA Chapada do Araripe. Foto: Paulohenrique.fotografias · CC BY-SA 4.0 · Wikimedia Commons';


const ICONES_CATEGORIA: Record<string, NomeIcone> = {
  museu: 'museum',
  monumento: 'account-balance',
  memorial: 'history-edu',
  'centro cultural': 'palette',
  'comida regional': 'rice-bowl',
  churrascaria: 'outdoor-grill',
  'bar e restaurante': 'local-bar',
  família: 'family-restroom',
  música: 'music-note',
  pizzaria: 'local-pizza',
  'frutos do mar': 'set-meal',
  cinema: 'movie',
  'festa religiosa': 'church',
  'lazer e natureza': 'park',
  igreja: 'church',
};

// Aceita uma categoria ou a lista do local (1..*): usa o primeiro ícone conhecido,
// dando preferência às categorias de tipo de lugar sobre as de público (Família).
export function iconeCategoria(nomes?: string | string[] | null): NomeIcone {
  const lista = (Array.isArray(nomes) ? nomes : [nomes ?? '']).map((n) => n.toLowerCase());
  const conhecidas = lista.filter((n) => ICONES_CATEGORIA[n]);
  const preferida = conhecidas.find((n) => n !== 'família') ?? conhecidas[0];
  return preferida ? ICONES_CATEGORIA[preferida] : 'place';
}

export const nomesTipo = {
  EquipamentoCultural: 'Equipamento cultural',
  EstabelecimentoGastronomico: 'Gastronomia',
  Evento: 'Evento',
} as const;

export const dataBr = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');

export function hojeIso(dias = 0) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Período de um evento: "05/12 · 19:00 – 23:00" ou "10/12 08:00 – 12/12 18:00".
export function periodoEvento(inicio?: string, fim?: string) {
  if (!inicio || !fim) return '';
  const i = new Date(inicio);
  const f = new Date(fim);
  const dia = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  const hora = (d: Date) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return dia(i) === dia(f) ? `${dia(i)} · ${hora(i)} – ${hora(f)}` : `${dia(i)} ${hora(i)} – ${dia(f)} ${hora(f)}`;
}
