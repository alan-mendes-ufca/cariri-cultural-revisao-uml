import type { NomeIcone } from './componentes';

// Imagem de capa da home do protótipo de IHC (Chapada do Araripe ao pôr do sol).
export const IMAGEM_CAPA =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCv93YyUs-fx8zyziE4ZppSqghS5TT2l6_SfDgr8IatOj9siZp1e_ePQmr1WfKOHr6cq6m6p2Ix3bNkfivoxZO2lrvdwVwJZhkHdh9r5RGpEoMjNYG7iPChpnBOVETNgzPPwiqVAFdzZ9oBZCyWCQ84mKxn6iEMuN6lgcFvIyzKik5c1qbzAuSCpTDJbMeUvQDzmNoyyrzOuE4LQV-nJ4hwhakWb6CZyYgetIeQR-FbCu4UH75ZnTRjsaKt7cYEXix9gTjExhRnPT8';

const ICONES_CATEGORIA: Record<string, NomeIcone> = {
  museu: 'museum',
  'centro cultural': 'account-balance',
  teatro: 'theater-comedy',
  restaurante: 'restaurant',
  'comida regional': 'rice-bowl',
  café: 'local-cafe',
  festa: 'celebration',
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
