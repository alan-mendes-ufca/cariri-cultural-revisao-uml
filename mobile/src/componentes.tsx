// Componentes visuais no padrão do protótipo de IHC (g6): cabeçalho branco com
// a marca em vermelho, alternância de tema, barra de navegação inferior,
// chips em pílula, campos preenchidos e cartões com sombra leve.
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ComponentProps, ReactNode, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { ApiError, Estado } from './api';
import { Rota, useApp } from './navegacao';
import { Cores, espaco, fonte, raio, tipo, useTema } from './tema';

export type NomeIcone = ComponentProps<typeof MaterialIcons>['name'];

export function Icone({ nome, tamanho = 22, cor }: { nome: NomeIcone; tamanho?: number; cor?: string }) {
  const { cores } = useTema();
  return <MaterialIcons name={nome} size={tamanho} color={cor ?? cores.onSurface} />;
}

export function useEstilos() {
  const { cores } = useTema();
  return useMemo(() => criarEstilos(cores), [cores]);
}

// ---------- Estrutura da tela ----------

export function Tela({
  children,
  titulo,
  eyebrow,
  subtitulo,
  topo,
  semMargem = false,
}: {
  children: ReactNode;
  titulo?: string;
  eyebrow?: string;
  subtitulo?: string;
  topo?: ReactNode; // conteúdo de largura total antes do título (ex.: imagem de capa)
  semMargem?: boolean;
}) {
  const e = useEstilos();
  return (
    <View style={e.tela}>
      <Cabecalho />
      <ScrollView contentContainerStyle={{ paddingBottom: 96 }} keyboardShouldPersistTaps="handled">
        {topo}
        <View style={[e.conteudo, semMargem && { paddingHorizontal: 0 }]}>
          {eyebrow ? <Text style={e.eyebrow}>{eyebrow}</Text> : null}
          {titulo ? (
            <Text style={e.titulo} accessibilityRole="header">
              {titulo}
            </Text>
          ) : null}
          {subtitulo ? <Text style={e.texto}>{subtitulo}</Text> : null}
          {children}
        </View>
      </ScrollView>
      <BarraInferior />
    </View>
  );
}

function Cabecalho() {
  const { podeVoltar, voltar } = useApp();
  const { cores } = useTema();
  const e = useEstilos();
  const [menuAberto, setMenuAberto] = useState(false);
  return (
    <View style={e.cabecalho}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.sm }}>
        {podeVoltar ? (
          <Pressable onPress={voltar} accessibilityRole="button" accessibilityLabel="Voltar" hitSlop={12}>
            <Icone nome="arrow-back" cor={cores.primary} />
          </Pressable>
        ) : (
          <Pressable onPress={() => setMenuAberto(true)} accessibilityRole="button" accessibilityLabel="Abrir menu" hitSlop={12}>
            <Icone nome="menu" cor={cores.primary} />
          </Pressable>
        )}
        <Text style={e.marca}>Cariri Cultural</Text>
      </View>
      <AlternarTema />
      <MenuLateral aberto={menuAberto} fechar={() => setMenuAberto(false)} />
    </View>
  );
}

// Menu lateral (gaveta) aberto pelo ícone ☰ do cabeçalho.
function MenuLateral({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const { trocarAba, sessao, sair, rota } = useApp();
  const { cores, escuro, alternar } = useTema();
  const itens: { rotulo: string; icone: NomeIcone; rota: Rota }[] = sessao
    ? [
        { rotulo: 'Painel do gestor', icone: 'dashboard', rota: { nome: 'painel' } },
        ...(sessao.administrador.perfil === 'AdministradorPlataforma'
          ? [{ rotulo: 'Novo equipamento cultural', icone: 'add-business' as NomeIcone, rota: { nome: 'formEquipamento' } as Rota }]
          : []),
        { rotulo: 'Explorar o Cariri', icone: 'explore', rota: { nome: 'explorar' } },
        { rotulo: 'Minha conta', icone: 'person', rota: { nome: 'conta' } },
      ]
    : [
        { rotulo: 'Início', icone: 'home', rota: { nome: 'inicio' } },
        { rotulo: 'Explorar o Cariri', icone: 'explore', rota: { nome: 'explorar' } },
        { rotulo: 'Área do gestor', icone: 'storefront', rota: { nome: 'login' } },
      ];
  const abrir = (r: Rota) => {
    fechar();
    trocarAba(r);
  };
  return (
    <Modal transparent visible={aberto} animationType="fade" onRequestClose={fechar}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View
          style={{
            width: 290,
            maxWidth: '85%',
            backgroundColor: cores.surfaceContainerLowest,
            paddingTop: Platform.OS === 'web' ? 20 : 56,
            paddingHorizontal: espaco.margem,
            gap: 4,
            ...sombra(16),
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: espaco.stack }}>
            <Text style={[tipo.headlineMd, { color: cores.primary, fontFamily: fonte.negrito }]}>Cariri Cultural</Text>
            <Pressable onPress={fechar} accessibilityRole="button" accessibilityLabel="Fechar menu" hitSlop={12}>
              <Icone nome="close" cor={cores.onSurfaceVariant} />
            </Pressable>
          </View>
          {sessao ? (
            <Text style={[tipo.caption, { color: cores.onSurfaceVariant, marginBottom: espaco.base }]}>
              Conectado como {sessao.administrador.nome}
            </Text>
          ) : null}
          {itens.map((item) => {
            const ativo = item.rota.nome === rota.nome;
            return (
              <Pressable
                key={item.rotulo}
                onPress={() => abrir(item.rota)}
                accessibilityRole="menuitem"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: espaco.sm,
                  paddingVertical: 12,
                  paddingHorizontal: espaco.sm,
                  borderRadius: raio.pilula,
                  backgroundColor: ativo ? cores.secondaryFixed : 'transparent',
                }}
              >
                <Icone nome={item.icone} cor={ativo ? cores.primary : cores.onSurfaceVariant} />
                <Text style={[tipo.labelMd, { color: ativo ? cores.primary : cores.onSurface }]}>{item.rotulo}</Text>
              </Pressable>
            );
          })}
          <View style={{ height: 1, backgroundColor: cores.outlineVariant, marginVertical: espaco.sm }} />
          <Pressable onPress={alternar} accessibilityRole="switch" accessibilityState={{ checked: escuro }} style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.sm, paddingVertical: 12, paddingHorizontal: espaco.sm }}>
            <Icone nome={escuro ? 'light-mode' : 'dark-mode'} cor={cores.onSurfaceVariant} />
            <Text style={[tipo.labelMd, { color: cores.onSurface }]}>{escuro ? 'Tema claro' : 'Tema escuro'}</Text>
          </Pressable>
          <Pressable onPress={() => abrir({ nome: 'sobre' })} accessibilityRole="menuitem" style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.sm, paddingVertical: 12, paddingHorizontal: espaco.sm }}>
            <Icone nome="info-outline" cor={cores.onSurfaceVariant} />
            <Text style={[tipo.labelMd, { color: cores.onSurface }]}>Sobre os dados e fotos</Text>
          </Pressable>
          {sessao ? (
            <Pressable
              onPress={() => {
                fechar();
                sair();
              }}
              accessibilityRole="menuitem"
              style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.sm, paddingVertical: 12, paddingHorizontal: espaco.sm }}
            >
              <Icone nome="logout" cor={cores.primary} />
              <Text style={[tipo.labelMd, { color: cores.primary }]}>Sair</Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable style={{ flex: 1, backgroundColor: cores.scrim }} onPress={fechar} accessibilityLabel="Fechar menu" />
      </View>
    </Modal>
  );
}

// Botão de tema do protótipo: trilho com bolinha vermelha e ícone de lua/sol.
function AlternarTema() {
  const { cores, escuro, alternar } = useTema();
  return (
    <Pressable
      onPress={alternar}
      accessibilityRole="switch"
      accessibilityLabel="Modo escuro"
      accessibilityState={{ checked: escuro }}
      style={{
        width: 52,
        height: 28,
        borderRadius: raio.pilula,
        backgroundColor: cores.surfaceContainerHigh,
        flexDirection: escuro ? 'row-reverse' : 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 3,
      }}
    >
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: cores.primary }} />
      <Icone nome={escuro ? 'light-mode' : 'dark-mode'} tamanho={14} cor={cores.onSurfaceVariant} />
    </Pressable>
  );
}

interface Aba {
  rotulo: string;
  icone: NomeIcone;
  rota: Rota;
  ativa: (r: Rota) => boolean;
}

function BarraInferior() {
  const { rota, trocarAba, sessao } = useApp();
  const { cores } = useTema();
  const e = useEstilos();

  const abas: Aba[] = sessao
    ? [
        {
          rotulo: 'Painel',
          icone: 'dashboard',
          rota: { nome: 'painel' },
          ativa: (r) => ['painel', 'atracoes', 'formAtracao', 'ofertas', 'formOferta'].includes(r.nome),
        },
        ...(sessao.administrador.perfil === 'AdministradorPlataforma'
          ? [{ rotulo: 'Novo', icone: 'add-business' as NomeIcone, rota: { nome: 'formEquipamento' } as Rota, ativa: (r: Rota) => r.nome === 'formEquipamento' }]
          : []),
        { rotulo: 'Explorar', icone: 'explore', rota: { nome: 'explorar' }, ativa: (r) => r.nome === 'explorar' || r.nome === 'perfil' },
        { rotulo: 'Perfil', icone: 'person', rota: { nome: 'conta' }, ativa: (r) => r.nome === 'conta' },
      ]
    : [
        { rotulo: 'Início', icone: 'home', rota: { nome: 'inicio' }, ativa: (r) => r.nome === 'inicio' },
        { rotulo: 'Explorar', icone: 'explore', rota: { nome: 'explorar' }, ativa: (r) => r.nome === 'explorar' || r.nome === 'perfil' },
        { rotulo: 'Gestor', icone: 'storefront', rota: { nome: 'login' }, ativa: (r) => r.nome === 'login' },
      ];

  return (
    <View style={e.barraInferior}>
      {abas.map((aba) => {
        const ativa = aba.ativa(rota);
        const cor = ativa ? cores.primary : cores.onSurfaceVariant;
        return (
          <Pressable
            key={aba.rotulo}
            onPress={() => trocarAba(aba.rota)}
            accessibilityRole="tab"
            accessibilityState={{ selected: ativa }}
            style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4 }}
          >
            <Icone nome={aba.icone} cor={cor} />
            <Text style={[tipo.caption, { color: cor, fontFamily: ativa ? fonte.semi : fonte.medio }]}>{aba.rotulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------- Controles ----------

export function Botao({
  texto,
  onPress,
  tipo: variante = 'primario',
  icone,
  desabilitado,
  estilo,
}: {
  texto: string;
  onPress: () => void;
  tipo?: 'primario' | 'pilula' | 'contorno' | 'perigo' | 'texto';
  icone?: NomeIcone;
  desabilitado?: boolean;
  estilo?: ViewStyle;
}) {
  const { cores, escuro } = useTema();
  const preenchido = variante === 'primario' || variante === 'pilula' || variante === 'perigo';
  // No escuro, cores.error é um rosa claro: o botão de perigo usa errorContainer para manter o contraste.
  const fundoPerigo = escuro ? cores.errorContainer : cores.error;
  const textoPerigo = escuro ? cores.onErrorContainer : cores.onPrimary;
  const fundo = variante === 'perigo' ? fundoPerigo : preenchido ? cores.primaryContainer : 'transparent';
  const corTexto = variante === 'perigo' ? textoPerigo : preenchido ? cores.onPrimary : cores.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado}
      accessibilityRole="button"
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          gap: espaco.base,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: fundo,
          borderRadius: variante === 'primario' || variante === 'perigo' ? raio.xl : raio.pilula,
          paddingVertical: variante === 'texto' ? 6 : 14,
          paddingHorizontal: variante === 'texto' ? 4 : 20,
          borderWidth: variante === 'contorno' ? 1.5 : 0,
          borderColor: cores.outline,
          opacity: pressed || desabilitado ? 0.7 : 1,
        },
        preenchido && sombra(4),
        estilo,
      ]}
    >
      {icone ? <Icone nome={icone} tamanho={20} cor={corTexto} /> : null}
      <Text style={[tipo.labelMd, { color: corTexto, fontFamily: fonte.semi }]}>{texto}</Text>
    </Pressable>
  );
}

export function Campo({
  rotulo,
  erro,
  icone,
  ...props
}: TextInputProps & { rotulo: string; erro?: boolean; icone?: NomeIcone }) {
  const { cores } = useTema();
  const e = useEstilos();
  return (
    <View style={{ gap: 6 }}>
      <Text style={e.rotulo}>{rotulo}</Text>
      <View style={[e.campo, props.multiline && { alignItems: 'flex-start' }, erro && { borderColor: cores.error, borderWidth: 2 }]}>
        <TextInput
          accessibilityLabel={rotulo}
          placeholderTextColor={cores.outline}
          style={[
            tipo.bodyMd,
            { flex: 1, color: cores.onSurface, paddingVertical: 12 },
            props.multiline && { minHeight: 96, textAlignVertical: 'top' },
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
          ]}
          {...props}
        />
        {icone ? <Icone nome={icone} cor={cores.outline} /> : null}
      </View>
    </View>
  );
}

// Busca em pílula da home e da tela Explorar.
export function CampoBusca({
  valor,
  aoMudar,
  aoEnviar,
  elevado,
}: {
  valor: string;
  aoMudar: (v: string) => void;
  aoEnviar: () => void;
  elevado?: boolean;
}) {
  const { cores } = useTema();
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.sm,
          backgroundColor: cores.surfaceContainerLowest,
          borderRadius: raio.pilula,
          paddingHorizontal: 18,
          borderWidth: elevado ? 0 : 1,
          borderColor: cores.outlineVariant,
        },
        elevado && sombra(8),
      ]}
    >
      <Icone nome="search" cor={cores.primary} />
      <TextInput
        accessibilityLabel="Termo de busca"
        placeholder="Explore Crato, Juazeiro, Barbalha..."
        placeholderTextColor={cores.outline}
        value={valor}
        onChangeText={aoMudar}
        onSubmitEditing={aoEnviar}
        returnKeyType="search"
        style={[
          tipo.bodyMd,
          { flex: 1, color: cores.onSurface, paddingVertical: 14 },
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
        ]}
      />
      {valor ? (
        <Pressable onPress={aoEnviar} accessibilityRole="button" accessibilityLabel="Pesquisar" hitSlop={8}>
          <Icone nome="arrow-forward" cor={cores.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Chip({
  texto,
  selecionado,
  onPress,
  icone,
  suave,
}: {
  texto: string;
  selecionado?: boolean;
  onPress?: () => void;
  icone?: NomeIcone;
  suave?: boolean; // chips de sugestão (rosados) do protótipo
}) {
  const { cores } = useTema();
  const fundo = selecionado ? cores.primaryContainer : suave ? cores.secondaryFixed : cores.surfaceContainerLowest;
  const corTexto = selecionado ? cores.onPrimary : suave ? cores.onSecondaryFixed : cores.onSurface;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'checkbox' : undefined}
      accessibilityState={onPress ? { checked: !!selecionado } : undefined}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: raio.pilula,
        backgroundColor: fundo,
        borderWidth: selecionado || suave ? 0 : 1,
        borderColor: cores.outlineVariant,
      }}
    >
      {icone ? <Icone nome={icone} tamanho={16} cor={corTexto} /> : null}
      <Text style={[tipo.labelMd, { color: corTexto }]}>{texto}</Text>
    </Pressable>
  );
}

// Etiqueta em caixa alta, como "FAMÍLIA" e "ACESSIBILIDADE" nos cartões do protótipo.
export function Etiqueta({ texto, cor, fundo }: { texto: string; cor?: string; fundo?: string }) {
  const { cores } = useTema();
  return (
    <View style={{ backgroundColor: fundo ?? cores.surfaceContainerHigh, borderRadius: raio.padrao, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={[tipo.caption, { color: cor ?? cores.onSurfaceVariant, fontFamily: fonte.negrito, letterSpacing: 0.6 }]}>
        {texto.toUpperCase()}
      </Text>
    </View>
  );
}

const rotuloEstado: Record<Estado, string> = {
  PUBLICADO: 'Publicado',
  PENDENTE: 'Pendente',
  INATIVO: 'Inativo',
  ARQUIVADO: 'Arquivado',
};

export function SeloEstado({ estado }: { estado: Estado }) {
  const { cores } = useTema();
  const paleta: Record<Estado, { cor: string; fundo: string }> = {
    PUBLICADO: { cor: cores.onSucesso, fundo: cores.sucesso },
    PENDENTE: { cor: cores.aviso, fundo: cores.avisoContainer },
    INATIVO: { cor: cores.onSurfaceVariant, fundo: cores.surfaceContainerHighest },
    ARQUIVADO: { cor: cores.onSurfaceVariant, fundo: cores.surfaceContainerHigh },
  };
  return <Etiqueta texto={rotuloEstado[estado]} {...paleta[estado]} />;
}

// Mostra o erro da API com o fluxo (E1, E2...) e a regra, para ligar a tela ao modelo.
export function MensagemErro({ erro }: { erro: unknown }) {
  const { cores } = useTema();
  const e = useEstilos();
  if (!erro) return null;
  const corpo = erro instanceof ApiError ? erro.corpo : { message: String((erro as Error)?.message ?? erro), action: undefined };
  const ref = erro instanceof ApiError ? [erro.corpo.codigo, erro.corpo.regra].filter(Boolean).join(' · ') : '';
  return (
    <View style={[e.faixa, { backgroundColor: cores.errorContainer }]} accessibilityRole="alert">
      <Icone nome="error-outline" cor={cores.onErrorContainer} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[tipo.labelMd, { color: cores.onErrorContainer }]}>{corpo.message}</Text>
        {corpo.action ? <Text style={[tipo.bodyMd, { color: cores.onErrorContainer }]}>{corpo.action}</Text> : null}
        {ref ? <Text style={[tipo.caption, { color: cores.onErrorContainer, fontFamily: fonte.negrito }]}>{ref}</Text> : null}
      </View>
    </View>
  );
}

export function Aviso({ texto, icone = 'info-outline' }: { texto: string; icone?: NomeIcone }) {
  const { cores } = useTema();
  const e = useEstilos();
  return (
    <View style={[e.faixa, { backgroundColor: cores.avisoContainer }]}>
      <Icone nome={icone} cor={cores.aviso} />
      <Text style={[tipo.bodyMd, { color: cores.aviso, flex: 1 }]}>{texto}</Text>
    </View>
  );
}

export function Carregando() {
  const { cores } = useTema();
  return <ActivityIndicator color={cores.primary} style={{ marginVertical: espaco.md }} />;
}

export function Cartao({ children, onPress, estilo }: { children: ReactNode; onPress?: () => void; estilo?: ViewStyle }) {
  const e = useEstilos();
  if (!onPress) return <View style={[e.cartao, estilo]}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [e.cartao, estilo, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  );
}

// Cartão de informação do perfil (HORÁRIO, PREÇOS, ACESSIBILIDADE, SEGURANÇA).
export function CartaoInfo({ icone, rotulo, valor }: { icone: NomeIcone; rotulo: string; valor?: string | null }) {
  const { cores } = useTema();
  const e = useEstilos();
  if (!valor) return null;
  return (
    <View style={[e.cartaoInfo]}>
      <Icone nome={icone} cor={cores.primary} />
      <Text style={[tipo.caption, { color: cores.onSurfaceVariant, fontFamily: fonte.negrito, letterSpacing: 0.6 }]}>
        {rotulo.toUpperCase()}
      </Text>
      <Text style={[tipo.labelMd, { color: cores.onSurface }]}>{valor}</Text>
    </View>
  );
}

// Confirmação própria: Alert.alert não funciona na versão web.
export function Confirmacao({
  visivel,
  titulo,
  mensagem,
  textoConfirmar,
  onConfirmar,
  onCancelar,
}: {
  visivel: boolean;
  titulo: string;
  mensagem: string;
  textoConfirmar: string;
  onConfirmar: () => void;
  onCancelar: () => void;
}) {
  const { cores } = useTema();
  const e = useEstilos();
  return (
    <Modal transparent visible={visivel} animationType="fade" onRequestClose={onCancelar}>
      <View style={{ flex: 1, backgroundColor: cores.scrim, justifyContent: 'center', padding: espaco.md }}>
        <View style={[e.cartao, { gap: espaco.sm, maxWidth: 480, width: '100%', alignSelf: 'center', padding: espaco.md }]}>
          <Text style={e.subtitulo}>{titulo}</Text>
          <Text style={e.texto}>{mensagem}</Text>
          <View style={{ flexDirection: 'row', gap: espaco.sm, justifyContent: 'flex-end', marginTop: espaco.base }}>
            <Botao texto="Cancelar" tipo="contorno" onPress={onCancelar} />
            <Botao texto={textoConfirmar} tipo="perigo" onPress={onConfirmar} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function sombra(nivel: number): ViewStyle {
  return Platform.select({
    web: { boxShadow: `0 ${nivel / 2}px ${nivel * 2}px rgba(0,0,0,0.08)` } as ViewStyle,
    default: {
      shadowColor: '#000',
      shadowOpacity: 0.08,
      shadowRadius: nivel,
      shadowOffset: { width: 0, height: nivel / 2 },
      elevation: Math.round(nivel / 2),
    },
  }) as ViewStyle;
}

function criarEstilos(c: Cores) {
  return StyleSheet.create({
    tela: { flex: 1, backgroundColor: c.background },
    cabecalho: {
      paddingTop: Platform.OS === 'web' ? 14 : 48,
      paddingBottom: 14,
      paddingHorizontal: espaco.margem,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: c.surfaceContainerLowest,
      borderBottomWidth: 1,
      borderBottomColor: c.surfaceContainerHigh,
    },
    marca: { ...tipo.headlineMd, fontFamily: fonte.negrito, color: c.primary },
    conteudo: {
      padding: espaco.container,
      gap: espaco.stack,
      maxWidth: 760,
      width: '100%',
      alignSelf: 'center',
    },
    eyebrow: { ...tipo.caption, fontFamily: fonte.negrito, color: c.primary, letterSpacing: 1.2 },
    titulo: { ...tipo.headlineLg, color: c.onSurface },
    subtitulo: { ...tipo.headlineMd, color: c.onSurface },
    texto: { ...tipo.bodyMd, color: c.onSurfaceVariant },
    rotulo: { ...tipo.labelMd, color: c.onSurface },
    campo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.base,
      backgroundColor: c.surfaceContainerHigh,
      borderRadius: raio.xl,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    cartao: {
      backgroundColor: c.surfaceContainerLowest,
      borderRadius: raio.card,
      padding: espaco.margem,
      gap: espaco.base,
      borderWidth: 1,
      borderColor: c.surfaceContainerHigh,
      ...sombra(6),
    },
    cartaoInfo: {
      flexBasis: '47%',
      flexGrow: 1,
      backgroundColor: c.surfaceContainerLow,
      borderRadius: raio.card,
      padding: espaco.margem,
      gap: 6,
      borderWidth: 1,
      borderColor: c.surfaceContainerHigh,
    },
    faixa: { flexDirection: 'row', gap: espaco.sm, padding: espaco.sm, borderRadius: raio.xl, alignItems: 'flex-start' },
    barraInferior: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      flexDirection: 'row',
      backgroundColor: c.surfaceContainerLowest,
      borderTopWidth: 1,
      borderTopColor: c.outlineVariant,
      paddingTop: 6,
      paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    },
  });
}
