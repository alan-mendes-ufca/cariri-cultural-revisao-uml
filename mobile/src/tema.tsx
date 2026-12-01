// Tokens visuais do protótipo de IHC (equipe 6, repositório g6): as mesmas
// cores claras e escuras (Material 3 gerado pelo Stitch), a fonte Montserrat,
// os raios de borda e o espaçamento. Fonte: tailwind.config e :root das páginas
// em cariri-cultural-prototype/public/pages.
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

const rgb = (r: number, g: number, b: number) => `rgb(${r}, ${g}, ${b})`;

const claro = {
  primary: rgb(162, 5, 19),
  onPrimary: rgb(255, 255, 255),
  primaryContainer: rgb(198, 40, 40),
  onPrimaryContainer: rgb(255, 224, 221),
  secondary: rgb(182, 23, 30),
  secondaryFixed: rgb(255, 218, 214),
  onSecondaryFixed: rgb(65, 0, 3),
  background: rgb(249, 249, 249),
  surface: rgb(249, 249, 249),
  surfaceContainerLowest: rgb(255, 255, 255),
  surfaceContainerLow: rgb(243, 243, 243),
  surfaceContainer: rgb(238, 238, 238),
  surfaceContainerHigh: rgb(232, 232, 232),
  surfaceContainerHighest: rgb(226, 226, 226),
  onSurface: rgb(26, 28, 28),
  onSurfaceVariant: rgb(91, 64, 61),
  outline: rgb(143, 112, 108),
  outlineVariant: rgb(228, 190, 186),
  error: rgb(186, 26, 26),
  errorContainer: rgb(255, 218, 214),
  onErrorContainer: rgb(147, 0, 10),
  sucesso: rgb(21, 128, 61), // "ABERTO AGORA" do protótipo (text-green-700)
  onSucesso: rgb(255, 255, 255),
  aviso: rgb(146, 64, 14),
  avisoContainer: rgb(254, 243, 199),
  scrim: 'rgba(0, 0, 0, 0.45)',
};

// :root.dark do protótipo: o vermelho vira verde-azulado.
const escuro: typeof claro = {
  primary: rgb(15, 163, 146),
  onPrimary: rgb(255, 255, 255),
  primaryContainer: rgb(15, 163, 146),
  onPrimaryContainer: rgb(255, 255, 255),
  secondary: rgb(15, 163, 146),
  secondaryFixed: rgb(38, 36, 36),
  onSecondaryFixed: rgb(15, 163, 146),
  background: rgb(26, 25, 24),
  surface: rgb(32, 31, 31),
  surfaceContainerLowest: rgb(15, 14, 14),
  surfaceContainerLow: rgb(32, 31, 31),
  surfaceContainer: rgb(38, 36, 36),
  surfaceContainerHigh: rgb(48, 46, 46),
  surfaceContainerHighest: rgb(59, 56, 56),
  onSurface: rgb(241, 241, 241),
  onSurfaceVariant: rgb(255, 255, 255),
  outline: rgb(168, 144, 140),
  outlineVariant: rgb(77, 63, 61),
  error: rgb(255, 180, 171),
  errorContainer: rgb(147, 0, 10),
  onErrorContainer: rgb(255, 218, 214),
  sucesso: rgb(74, 222, 128),
  onSucesso: rgb(5, 46, 22),
  aviso: rgb(253, 230, 138),
  avisoContainer: rgb(66, 50, 20),
  scrim: 'rgba(0, 0, 0, 0.6)',
};

export type Cores = typeof claro;

// Montserrat em cada peso (no React Native o peso escolhe o arquivo da fonte).
export const fonte = {
  regular: 'Montserrat_400Regular',
  medio: 'Montserrat_500Medium',
  semi: 'Montserrat_600SemiBold',
  negrito: 'Montserrat_700Bold',
};

// Escala tipográfica do tailwind.config do protótipo.
export const tipo = {
  displayLg: { fontFamily: fonte.negrito, fontSize: 40, lineHeight: 48 },
  headlineLg: { fontFamily: fonte.negrito, fontSize: 28, lineHeight: 36 },
  headlineMd: { fontFamily: fonte.semi, fontSize: 22, lineHeight: 30 },
  bodyLg: { fontFamily: fonte.regular, fontSize: 17, lineHeight: 26 },
  bodyMd: { fontFamily: fonte.regular, fontSize: 15, lineHeight: 22 },
  labelMd: { fontFamily: fonte.semi, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  caption: { fontFamily: fonte.medio, fontSize: 12, lineHeight: 16 },
};

export const raio = { padrao: 4, lg: 8, xl: 12, card: 16, folha: 28, pilula: 999 };
export const espaco = { xs: 4, base: 8, sm: 12, stack: 16, md: 24, lg: 48, margem: 16, container: 20 };

interface ContextoTema {
  cores: Cores;
  escuro: boolean;
  alternar: () => void;
}

const Contexto = createContext<ContextoTema | null>(null);

export function ProvedorTema({ children }: { children: ReactNode }) {
  const [modoEscuro, setModoEscuro] = useState(false);
  const valor = useMemo(
    () => ({ cores: modoEscuro ? escuro : claro, escuro: modoEscuro, alternar: () => setModoEscuro((m) => !m) }),
    [modoEscuro],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTema(): ContextoTema {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useTema fora do ProvedorTema');
  return ctx;
}
