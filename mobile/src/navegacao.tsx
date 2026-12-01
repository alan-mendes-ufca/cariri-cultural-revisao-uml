// Navegação em pilha simples (sem biblioteca extra) e a sessão administrativa.
// As abas da barra inferior seguem o protótipo de IHC: explorador (Início,
// Explorar, Gestor) e gestor (Painel, Novo, Perfil).
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import type { Administrador, Atracao, Oferta, PerfilLocal } from './api';

export type Rota =
  | { nome: 'inicio' }
  | { nome: 'explorar'; termo?: string; categoria?: string }
  | { nome: 'perfil'; localId: number }
  | { nome: 'login' }
  | { nome: 'painel' }
  | { nome: 'conta' }
  | { nome: 'atracoes'; equipamento: PerfilLocal }
  | { nome: 'formAtracao'; equipamento: PerfilLocal; atracao?: Atracao }
  | { nome: 'ofertas'; estabelecimento: PerfilLocal }
  | { nome: 'formOferta'; estabelecimento: PerfilLocal; oferta?: Oferta }
  | { nome: 'formEquipamento' }
  | { nome: 'sobre' };

interface Sessao {
  token: string;
  administrador: Administrador;
}

interface ContextoApp {
  rota: Rota;
  ir: (rota: Rota) => void;
  voltar: () => void;
  trocarAba: (rota: Rota) => void;
  podeVoltar: boolean;
  profundidade: string; // muda a cada troca de aba ou nova tela, para remontar telas iguais
  sessao: Sessao | null;
  entrar: (sessao: Sessao) => void;
  sair: () => void;
}

const Contexto = createContext<ContextoApp | null>(null);

export function ProvedorApp({ children }: { children: ReactNode }) {
  const [pilha, setPilha] = useState<Rota[]>([{ nome: 'inicio' }]);
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [geracao, setGeracao] = useState(0);

  const ir = useCallback((rota: Rota) => setPilha((p) => [...p, rota]), []);
  const voltar = useCallback(() => setPilha((p) => (p.length > 1 ? p.slice(0, -1) : p)), []);
  const trocarAba = useCallback((rota: Rota) => {
    setPilha([rota]);
    setGeracao((g) => g + 1);
  }, []);
  const entrar = useCallback((s: Sessao) => {
    setSessao(s);
    setPilha([{ nome: 'painel' }]);
  }, []);
  const sair = useCallback(() => {
    setSessao(null);
    setPilha([{ nome: 'inicio' }]);
  }, []);

  const valor = useMemo(
    () => ({
      rota: pilha[pilha.length - 1],
      ir,
      voltar,
      trocarAba,
      podeVoltar: pilha.length > 1,
      profundidade: `${geracao}-${pilha.length}`,
      sessao,
      entrar,
      sair,
    }),
    [pilha, geracao, ir, voltar, trocarAba, sessao, entrar, sair],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useApp(): ContextoApp {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useApp fora do ProvedorApp');
  return ctx;
}
