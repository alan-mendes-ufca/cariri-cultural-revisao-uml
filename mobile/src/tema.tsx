// Tokens visuais do Cariri Cultural: preserva a identidade cultural (carmim/terracota
// no claro e verde-azulado no escuro, com fonte Montserrat), refinada para superfícies
// quentes, bordas sutis e contraste hierárquico claro nos dois temas.
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { Platform } from 'react-native';

const rgb = (r: number, g: number, b: number) => `rgb(${r}, ${g}, ${b})`;
const CHAVE_TEMA = 'cariri_theme';

function lerTemaInicial(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(CHAVE_TEMA) === 'dark';
  } catch {
    return false;
  }
}

const claro = {
  primary: rgb(162, 5, 19),
  onPrimary: rgb(255, 255, 255),
  primaryContainer: rgb(198, 40, 40),
  onPrimaryContainer: rgb(255, 228, 225),
  secondary: rgb(182, 23, 30),
  secondaryFixed: rgb(253, 236, 234),
  onSecondaryFixed: rgb(118, 12, 20),
  background: rgb(250, 248, 246),
  surface: rgb(250, 248, 246),
  surfaceContainerLowest: rgb(255, 255, 255),
  surfaceContainerLow: rgb(245, 241, 238),
  surfaceContainer: rgb(240, 235, 231),
  surfaceContainerHigh: rgb(235, 229, 224),
  surfaceContainerHighest: rgb(226, 219, 214),
  onSurface: rgb(28, 24, 23),
  onSurfaceVariant: rgb(105, 89, 85),
  outline: rgb(156, 137, 132),
  outlineVariant: rgb(234, 226, 221),
  error: rgb(186, 26, 26),
  errorContainer: rgb(255, 232, 229),
  onErrorContainer: rgb(138, 12, 18),
  sucesso: rgb(21, 128, 61),
  sucessoContainer: rgb(220, 252, 231),
  onSucesso: rgb(255, 255, 255),
  aviso: rgb(146, 64, 14),
  avisoContainer: rgb(254, 243, 199),
  scrim: 'rgba(20, 14, 12, 0.5)',
};

// Modo escuro: mantém o verde-azulado característico com hierarquia de cinzas quentes.
const escuro: typeof claro = {
  primary: rgb(20, 184, 166),
  onPrimary: rgb(8, 36, 33),
  primaryContainer: rgb(15, 148, 133),
  onPrimaryContainer: rgb(255, 255, 255),
  secondary: rgb(45, 212, 191),
  secondaryFixed: 'rgba(20, 184, 166, 0.16)',
  onSecondaryFixed: rgb(94, 234, 212),
  background: rgb(20, 19, 19),
  surface: rgb(26, 25, 25),
  surfaceContainerLowest: rgb(30, 29, 28),
  surfaceContainerLow: rgb(36, 35, 34),
  surfaceContainer: rgb(42, 40, 39),
  surfaceContainerHigh: rgb(50, 48, 47),
  surfaceContainerHighest: rgb(62, 59, 58),
  onSurface: rgb(245, 243, 242),
  onSurfaceVariant: rgb(176, 168, 164),
  outline: rgb(138, 129, 125),
  outlineVariant: rgb(56, 52, 50),
  error: rgb(255, 180, 171),
  errorContainer: rgb(120, 20, 24),
  onErrorContainer: rgb(255, 218, 214),
  sucesso: rgb(74, 222, 128),
  sucessoContainer: 'rgba(34, 197, 94, 0.18)',
  onSucesso: rgb(5, 46, 22),
  aviso: rgb(253, 230, 138),
  avisoContainer: rgb(66, 50, 20),
  scrim: 'rgba(0, 0, 0, 0.65)',
};

export type Cores = typeof claro;

export const fonte = {
  regular: 'Montserrat_400Regular',
  medio: 'Montserrat_500Medium',
  semi: 'Montserrat_600SemiBold',
  negrito: 'Montserrat_700Bold',
};

export const tipo = {
  displayLg: { fontFamily: fonte.negrito, fontSize: 34, lineHeight: 42, letterSpacing: -0.6 },
  headlineLg: { fontFamily: fonte.negrito, fontSize: 26, lineHeight: 33, letterSpacing: -0.4 },
  headlineMd: { fontFamily: fonte.semi, fontSize: 20, lineHeight: 27, letterSpacing: -0.2 },
  titleMd: { fontFamily: fonte.semi, fontSize: 17, lineHeight: 23, letterSpacing: -0.1 },
  bodyLg: { fontFamily: fonte.regular, fontSize: 16, lineHeight: 25 },
  bodyMd: { fontFamily: fonte.regular, fontSize: 14, lineHeight: 21 },
  labelMd: { fontFamily: fonte.semi, fontSize: 14, lineHeight: 20, letterSpacing: 0.1 },
  caption: { fontFamily: fonte.medio, fontSize: 12, lineHeight: 16 },
  captionSm: { fontFamily: fonte.semi, fontSize: 11, lineHeight: 14, letterSpacing: 0.4 },
};

export const raio = { padrao: 6, lg: 10, xl: 14, card: 18, folha: 26, pilula: 999 };
export const espaco = { xs: 4, base: 8, sm: 12, stack: 16, md: 24, lg: 40, margem: 16, container: 20 };

interface ContextoTema {
  cores: Cores;
  escuro: boolean;
  alternar: () => void;
}

const Contexto = createContext<ContextoTema | null>(null);

export function ProvedorTema({ children }: { children: ReactNode }) {
  const [modoEscuro, setModoEscuro] = useState(lerTemaInicial);
  const valor = useMemo(
    () => ({
      cores: modoEscuro ? escuro : claro,
      escuro: modoEscuro,
      alternar: () =>
        setModoEscuro((m) => {
          const proximo = !m;
          if (Platform.OS === 'web' && typeof window !== 'undefined') {
            try {
              window.localStorage.setItem(CHAVE_TEMA, proximo ? 'dark' : 'light');
            } catch {
              // ignora indisponibilidade de storage
            }
          }
          return proximo;
        }),
    }),
    [modoEscuro],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTema(): ContextoTema {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useTema fora do ProvedorTema');
  return ctx;
}
