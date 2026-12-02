// Cliente da API Next.js. No emulador Android use EXPO_PUBLIC_API_URL=http://10.0.2.2:3000;
// em um celular físico, o IP da máquina na rede (ex.: http://192.168.0.10:3000).
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export type Estado = 'PENDENTE' | 'PUBLICADO' | 'INATIVO' | 'ARQUIVADO';

export interface ErroApi {
  name: string;
  message: string;
  action?: string;
  status_code: number;
  codigo?: string;
  regra?: string;
  campos?: string[];
}

export class ApiError extends Error {
  constructor(public readonly corpo: ErroApi) {
    super(corpo.message);
  }
}

export interface Categoria {
  id: number;
  nome: string;
}

export interface LocalResumo {
  id: number;
  tipo_local: 'EquipamentoCultural' | 'EstabelecimentoGastronomico' | 'Evento';
  nome: string;
  descricao: string;
  cidade: string;
  categorias: string[]; // classificado em (1..*)
  estado: Estado;
  imagem: string | null;
  inicio?: string; // Evento
  fim?: string;
}

export interface Horario {
  dia_semana: number | null;
  data: string | null;
  abertura: string;
  fechamento: string;
  excepcional: boolean;
}

export interface Atracao {
  id: number;
  equipamento_id: number;
  titulo: string;
  descricao: string;
  horarios_visitacao: string;
  localizacao: string;
  valor_ingresso: number | null;
  acessibilidade: string;
  adequacao_infantil: string;
  seguranca_entorno: string;
  contato: string;
  estado: Estado;
  pendencias?: string[];
}

export interface Oferta {
  id: number;
  estabelecimento_id: number;
  titulo: string;
  descricao: string;
  responsavel: string;
  inicio_validade: string;
  fim_validade: string;
  estado: Estado;
  vigente: boolean;
  pendencias?: string[];
}

export interface PerfilLocal extends LocalResumo {
  descricao: string;
  endereco: string;
  contato: string;
  acessibilidade: string;
  adequacao_infantil: string;
  informacoes_seguranca: string;
  regras_do_local: string;
  fonte_dados: string;
  data_ultima_verificacao: string | null;
  alerta_procedencia: string | null;
  aberto_agora: boolean;
  horarios: Horario[];
  imagens: { id: number; url: string; legenda: string; foto_real: boolean }[];
  // subclasses
  tipo?: string;
  valor_entrada?: number | null;
  servicos_disponiveis?: string;
  atracoes?: Atracao[];
  cardapio?: string;
  faixa_precos?: string;
  couvert_artistico?: number | null;
  formato_atendimento?: string;
  ofertas?: Oferta[];
  inicio?: string;
  fim?: string;
  programacao_musical?: string;
  sede?: { id: number; nome: string; publicado: boolean } | null; // Evento: associação sedia
  eventos?: LocalResumo[]; // UC-009: agenda da sede
  pendencias?: string[];
}

export interface ResultadoBusca {
  termo: string;
  categorias: string[];
  total: number;
  resultados: LocalResumo[];
  filtros_sem_resultado: string[];
  sugestoes: string[];
}

export type Perfil = 'AdministradorPlataforma' | 'AdministradorEquipamento' | 'AdministradorEstabelecimento';

export interface Administrador {
  id: number;
  perfil: Perfil;
  nome: string;
  email: string;
}

async function request<T>(path: string, options: { method?: string; token?: string | null; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError({
      name: 'NetworkError',
      message: 'Não foi possível falar com a API.',
      action: `Confira se a API está rodando em ${API_URL}.`,
      status_code: 0,
    });
  }
  const texto = await response.text();
  const corpo = texto ? JSON.parse(texto) : null;
  if (!response.ok) throw new ApiError(corpo);
  return corpo as T;
}

export const api = {
  categorias: () => request<Categoria[]>('/api/v1/categorias'),
  destaques: () => request<LocalResumo[]>('/api/v1/destaques'),
  // UC-009: todos os eventos publicados, por data (chip "Eventos").
  agenda: () => request<LocalResumo[]>('/api/v1/agenda'),
  buscar: (termo: string, categorias: string[]) => {
    const params = new URLSearchParams();
    if (termo.trim()) params.set('termo', termo.trim());
    if (categorias.length) params.set('categorias', categorias.join(','));
    return request<ResultadoBusca>(`/api/v1/locais?${params.toString()}`);
  },
  perfil: (id: number) => request<PerfilLocal>(`/api/v1/locais/${id}`),

  login: (email: string, senha: string) =>
    request<{ token: string; administrador: Administrador; aviso: string | null }>('/api/v1/sessoes', { method: 'POST', body: { email, senha } }),
  logout: (token: string) => request('/api/v1/sessoes', { method: 'DELETE', token }),
  painel: (token: string) =>
    request<{ administrador: Administrador; locais: PerfilLocal[] }>('/api/v1/administrador', { token }),

  atracoes: (token: string, equipamentoId: number) =>
    request<Atracao[]>(`/api/v1/equipamentos/${equipamentoId}/atracoes`, { token }),
  criarAtracao: (token: string, equipamentoId: number, dados: object) =>
    request<Atracao>(`/api/v1/equipamentos/${equipamentoId}/atracoes`, { method: 'POST', token, body: dados }),
  editarAtracao: (token: string, id: number, dados: object) =>
    request<Atracao>(`/api/v1/atracoes/${id}`, { method: 'PATCH', token, body: dados }),
  removerAtracao: (token: string, id: number) => request<Atracao>(`/api/v1/atracoes/${id}`, { method: 'DELETE', token }),

  ofertas: (token: string, estabelecimentoId: number) =>
    request<Oferta[]>(`/api/v1/estabelecimentos/${estabelecimentoId}/ofertas`, { token }),
  criarOferta: (token: string, estabelecimentoId: number, dados: object) =>
    request<Oferta>(`/api/v1/estabelecimentos/${estabelecimentoId}/ofertas`, { method: 'POST', token, body: dados }),
  editarOferta: (token: string, id: number, dados: object) =>
    request<Oferta>(`/api/v1/ofertas/${id}`, { method: 'PATCH', token, body: dados }),
  removerOferta: (token: string, id: number) => request<Oferta>(`/api/v1/ofertas/${id}`, { method: 'DELETE', token }),

  // UC-090: eventos de uma sede (admin do local ou plataforma) ou todos (plataforma).
  eventos: (token: string, localSedeId?: number) =>
    request<PerfilLocal[]>(`/api/v1/eventos${localSedeId ? `?localSedeId=${localSedeId}` : ''}`, { token }),
  criarEvento: (token: string, dados: object) =>
    request<PerfilLocal>('/api/v1/eventos', { method: 'POST', token, body: dados }),

  criarEquipamento: (token: string, dados: object) =>
    request<PerfilLocal>('/api/v1/equipamentos', { method: 'POST', token, body: dados }),
  mudarEstadoLocal: (token: string, id: number, acao: 'publicar' | 'desativar' | 'reativar') =>
    request<PerfilLocal>(`/api/v1/locais/${id}/estado`, { method: 'POST', token, body: { acao } }),
};
