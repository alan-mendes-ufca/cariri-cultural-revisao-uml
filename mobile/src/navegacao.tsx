// Navegação em pilha simples, sem biblioteca extra, e a sessão administrativa.
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import type { Administrador, Atracao, Oferta, PerfilLocal } from './api';

export type Rota =
  | { nome: 'busca' }
  | { nome: 'perfil'; localId: number }
  | { nome: 'login' }
  | { nome: 'painel' }
  | { nome: 'atracoes'; equipamento: PerfilLocal }
  | { nome: 'formAtracao'; equipamento: PerfilLocal; atracao?: Atracao }
  | { nome: 'ofertas'; estabelecimento: PerfilLocal }
  | { nome: 'formOferta'; estabelecimento: PerfilLocal; oferta?: Oferta }
  | { nome: 'formEquipamento' };

interface Sessao {
  token: string;
  administrador: Administrador;
}

interface ContextoApp {
  rota: Rota;
  ir: (rota: Rota) => void;
  voltar: () => void;
  podeVoltar: boolean;
  sessao: Sessao | null;
  entrar: (sessao: Sessao) => void;
  sair: () => void;
}

const Contexto = createContext<ContextoApp | null>(null);

export function ProvedorApp({ children }: { children: ReactNode }) {
  const [pilha, setPilha] = useState<Rota[]>([{ nome: 'busca' }]);
  const [sessao, setSessao] = useState<Sessao | null>(null);

  const ir = useCallback((rota: Rota) => setPilha((p) => [...p, rota]), []);
  const voltar = useCallback(() => setPilha((p) => (p.length > 1 ? p.slice(0, -1) : p)), []);
  const entrar = useCallback((s: Sessao) => {
    setSessao(s);
    setPilha([{ nome: 'busca' }, { nome: 'painel' }]);
  }, []);
  const sair = useCallback(() => {
    setSessao(null);
    setPilha([{ nome: 'busca' }]);
  }, []);

  const valor = useMemo(
    () => ({ rota: pilha[pilha.length - 1], ir, voltar, podeVoltar: pilha.length > 1, sessao, entrar, sair }),
    [pilha, ir, voltar, sessao, entrar, sair],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useApp(): ContextoApp {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useApp fora do ProvedorApp');
  return ctx;
}
