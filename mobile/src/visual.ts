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
};

export function iconeCategoria(nome?: string | null): NomeIcone {
  return ICONES_CATEGORIA[(nome ?? '').toLowerCase()] ?? 'place';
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
