// Navegação em pilha com preservação de telas anteriores, sessão administrativa
// e lista de locais salvos pelo visitante.
// Separação de modos:
// - Visitante: Início, Explorar, Salvos, Conta (login do gestor entra por Conta → Login).
// - Gestor autenticado: Painel, Novo (plataforma), Catálogo, Conta.
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { api } from './api';
import type { Administrador, Atracao, LocalResumo, Oferta, PerfilLocal } from './api';

// Modo demonstração: com EXPO_PUBLIC_DEMO_SENHA definida ao iniciar o Expo, o app entra
// sozinho e abre no Painel. A conta vem de ?demo=<email> na URL (web), o que permite uma
// aba por perfil, ou de EXPO_PUBLIC_DEMO_EMAIL. Sem a senha, o comportamento é o normal.
//   EXPO_PUBLIC_DEMO_SENHA=cariri-teste-2026 npx expo start --web
//   http://localhost:8081/?demo=museu@cariri.test   (?demo=visitante: sem login)
function lerDemoEmail(): string | undefined {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const daUrl = new URLSearchParams(window.location.search).get('demo');
    if (daUrl === 'visitante') return undefined; // aba sem login
    if (daUrl) return daUrl;
  }
  return process.env.EXPO_PUBLIC_DEMO_EMAIL;
}
const DEMO_EMAIL = lerDemoEmail();
const DEMO_SENHA = process.env.EXPO_PUBLIC_DEMO_SENHA;

export type FiltroTipo = 'todos' | 'cultura' | 'gastronomia';

export type Rota =
  | { nome: 'inicio' }
  | { nome: 'explorar'; termo?: string; categoria?: string; tipoFiltro?: FiltroTipo; eventos?: boolean }
  | { nome: 'salvos' }
  | { nome: 'conta' }
  | { nome: 'perfil'; localId: number }
  | { nome: 'login' }
  | { nome: 'painel' }
  | { nome: 'atracoes'; equipamento: PerfilLocal }
  | { nome: 'formAtracao'; equipamento: PerfilLocal; atracao?: Atracao }
  | { nome: 'ofertas'; estabelecimento: PerfilLocal }
  | { nome: 'formOferta'; estabelecimento: PerfilLocal; oferta?: Oferta }
  | { nome: 'formEquipamento' }
  | { nome: 'eventos'; sede?: PerfilLocal } // sem sede: todos os eventos (plataforma)
  | { nome: 'formEvento'; sede?: PerfilLocal } // sem sede: evento em praça etc. (plataforma)
  | { nome: 'sobre' };

export interface QuadroPilha {
  chave: string;
  rota: Rota;
}

interface Sessao {
  token: string;
  administrador: Administrador;
  aviso?: string | null; // UC-038 A1: conta sem vínculo com local
}

interface ContextoApp {
  pilha: QuadroPilha[];
  rota: Rota;
  ir: (rota: Rota) => void;
  voltar: () => void;
  trocarAba: (rota: Rota) => void;
  podeVoltar: boolean;
  profundidade: string;
  sessao: Sessao | null;
  entrar: (sessao: Sessao) => void;
  sair: () => void;
  salvos: LocalResumo[];
  estaSalvo: (localId: number) => boolean;
  alternarSalvo: (local: LocalResumo) => void;
}

const CHAVE_SALVOS = 'cariri_salvos_v1';

function lerSalvosIniciais(): LocalResumo[] {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return [];
  try {
    const bruto = window.localStorage.getItem(CHAVE_SALVOS);
    const parsed = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function gravarSalvos(lista: LocalResumo[]) {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CHAVE_SALVOS, JSON.stringify(lista));
  } catch {
    // ignora indisponibilidade de storage
  }
}

const Contexto = createContext<ContextoApp | null>(null);

let proximoIdQuadro = 1;
const criarQuadro = (rota: Rota): QuadroPilha => ({
  chave: `${rota.nome}-${proximoIdQuadro++}`,
  rota,
});

export function ProvedorApp({ children }: { children: ReactNode }) {
  const [pilha, setPilha] = useState<QuadroPilha[]>(() => [criarQuadro({ nome: 'inicio' })]);
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [geracao, setGeracao] = useState(0);
  const [salvos, setSalvos] = useState<LocalResumo[]>(lerSalvosIniciais);

  const ir = useCallback((rota: Rota) => {
    setPilha((p) => [...p, criarQuadro(rota)]);
  }, []);

  const voltar = useCallback(() => {
    setPilha((p) => (p.length > 1 ? p.slice(0, -1) : p));
  }, []);

  const trocarAba = useCallback((rota: Rota) => {
    setPilha([criarQuadro(rota)]);
    setGeracao((g) => g + 1);
  }, []);

  const entrar = useCallback((s: Sessao) => {
    setSessao(s);
    setPilha([criarQuadro({ nome: 'painel' })]);
    setGeracao((g) => g + 1);
  }, []);

  useEffect(() => {
    if (!DEMO_EMAIL || !DEMO_SENHA) return;
    api
      .login(DEMO_EMAIL, DEMO_SENHA)
      .then(({ token, administrador, aviso }) => entrar({ token, administrador, aviso }))
      .catch((e) => console.warn('[demo] login automático falhou:', e));
  }, [entrar]);

  const sair = useCallback(() => {
    setSessao(null);
    setPilha([criarQuadro({ nome: 'inicio' })]);
    setGeracao((g) => g + 1);
  }, []);

  const estaSalvo = useCallback((localId: number) => salvos.some((s) => s.id === localId), [salvos]);

  const alternarSalvo = useCallback((local: LocalResumo) => {
    setSalvos((atuais) => {
      const existe = atuais.some((s) => s.id === local.id);
      const proximos = existe ? atuais.filter((s) => s.id !== local.id) : [local, ...atuais];
      gravarSalvos(proximos);
      return proximos;
    });
  }, []);

  const valor = useMemo(
    () => ({
      pilha,
      rota: pilha[pilha.length - 1].rota,
      ir,
      voltar,
      trocarAba,
      podeVoltar: pilha.length > 1,
      profundidade: `${geracao}-${pilha.length}`,
      sessao,
      entrar,
      sair,
      salvos,
      estaSalvo,
      alternarSalvo,
    }),
    [pilha, geracao, ir, voltar, trocarAba, sessao, entrar, sair, salvos, estaSalvo, alternarSalvo],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useApp(): ContextoApp {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useApp fora do ProvedorApp');
  return ctx;
}
