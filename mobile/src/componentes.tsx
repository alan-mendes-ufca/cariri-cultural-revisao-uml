// Sistema de componentes do Cariri Cultural:
// - Estrutura contextual por modo de tela (aba raiz, tela interna, imersiva, foco)
// - Barra inferior moderna (sem menu hambúrguer redundante; sem aba "Gestor" para visitante)
// - Controles consistentes nos temas claro e escuro, responsivos para mobile e web.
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

export const TOPO_SEGURO = Platform.OS === 'web' ? 16 : Platform.OS === 'ios' ? 54 : 42;

// ---------- Estrutura da tela ----------

export type ModoTela = 'aba' | 'interna' | 'imersiva' | 'foco';

export function Tela({
  children,
  modo = 'aba',
  tituloCabecalho,
  subtituloCabecalho,
  acaoDireita,
  rotuloVoltar,
  onVoltar,
  titulo,
  eyebrow,
  subtitulo,
  topo,
  cabecalhoFixo,
  rodape,
  semMargem = false,
  centralizado = false,
}: {
  children: ReactNode;
  modo?: ModoTela;
  tituloCabecalho?: string;
  subtituloCabecalho?: string;
  acaoDireita?: ReactNode;
  rotuloVoltar?: string;
  onVoltar?: () => void;
  titulo?: string;
  eyebrow?: string;
  subtitulo?: string;
  topo?: ReactNode;
  cabecalhoFixo?: ReactNode;
  rodape?: ReactNode;
  semMargem?: boolean;
  centralizado?: boolean;
}) {
  const e = useEstilos();
  const mostrarBarraInferior = modo === 'aba';
  const paddingBaseInferior = mostrarBarraInferior ? 104 : rodape ? 28 : 40;

  return (
    <View style={e.tela}>
      {modo === 'interna' ? (
        <CabecalhoInterno
          titulo={tituloCabecalho}
          subtitulo={subtituloCabecalho}
          acaoDireita={acaoDireita}
          onVoltar={onVoltar}
        />
      ) : null}

      {modo === 'foco' ? (
        <CabecalhoFoco rotulo={rotuloVoltar ?? 'Voltar'} onVoltar={onVoltar} acaoDireita={acaoDireita} />
      ) : null}

      {cabecalhoFixo ? <View style={e.cabecalhoFixo}>{cabecalhoFixo}</View> : null}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          { paddingBottom: paddingBaseInferior, flexGrow: centralizado ? 1 : undefined },
          centralizado && { justifyContent: 'center' },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {topo}
        <View
          style={[
            e.conteudo,
            semMargem && { paddingHorizontal: 0 },
            modo === 'aba' && !topo && !cabecalhoFixo && { paddingTop: TOPO_SEGURO + 6 },
            modo === 'foco' && { maxWidth: 460 },
          ]}
        >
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

      {rodape ? <View style={e.rodape}>{rodape}</View> : null}
      {mostrarBarraInferior ? <BarraInferior /> : null}
    </View>
  );
}

function CabecalhoInterno({
  titulo,
  subtitulo,
  acaoDireita,
  onVoltar,
}: {
  titulo?: string;
  subtitulo?: string;
  acaoDireita?: ReactNode;
  onVoltar?: () => void;
}) {
  const { voltar, podeVoltar, trocarAba, sessao } = useApp();
  const { cores } = useTema();
  const e = useEstilos();

  const acaoVoltar = onVoltar ?? (podeVoltar ? voltar : () => trocarAba({ nome: sessao ? 'painel' : 'inicio' }));

  return (
    <View style={e.cabecalhoInterno}>
      <View style={e.cabecalhoInternoInner}>
        <BotaoIcone icone="arrow-back" label="Voltar" variante="suave" onPress={acaoVoltar} />
        <View style={{ flex: 1 }}>
          {titulo ? (
            <Text style={[tipo.titleMd, { color: cores.onSurface }]} numberOfLines={1}>
              {titulo}
            </Text>
          ) : null}
          {subtitulo ? (
            <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]} numberOfLines={1}>
              {subtitulo}
            </Text>
          ) : null}
        </View>
        {acaoDireita}
      </View>
    </View>
  );
}

function CabecalhoFoco({
  rotulo,
  onVoltar,
  acaoDireita,
}: {
  rotulo: string;
  onVoltar?: () => void;
  acaoDireita?: ReactNode;
}) {
  const { voltar, podeVoltar, trocarAba } = useApp();
  const { cores } = useTema();
  const acaoVoltar = onVoltar ?? (podeVoltar ? voltar : () => trocarAba({ nome: 'inicio' }));

  return (
    <View
      style={{
        paddingTop: TOPO_SEGURO,
        paddingBottom: 8,
        paddingHorizontal: espaco.margem,
      }}
    >
      <View
        style={{
          maxWidth: 760,
          width: '100%',
          alignSelf: 'center',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Pressable
          onPress={acaoVoltar}
          accessibilityRole="button"
          accessibilityLabel={rotulo}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingVertical: 8,
            paddingHorizontal: 12,
            borderRadius: raio.pilula,
            backgroundColor: cores.surfaceContainerLow,
            opacity: pressed ? 0.75 : 1,
          })}
        >
          <Icone nome="arrow-back" tamanho={18} cor={cores.onSurface} />
          <Text style={[tipo.labelMd, { color: cores.onSurface }]}>{rotulo}</Text>
        </Pressable>
        {acaoDireita}
      </View>
    </View>
  );
}

// ---------- Barra de navegação inferior ----------

interface Aba {
  rotulo: string;
  icone: NomeIcone;
  iconeAtivo?: NomeIcone;
  rota: Rota;
  ativa: (r: Rota) => boolean;
  badge?: number;
}

function BarraInferior() {
  const { rota, trocarAba, sessao, salvos } = useApp();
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
          ? [
              {
                rotulo: 'Novo',
                icone: 'add-circle-outline' as NomeIcone,
                iconeAtivo: 'add-circle' as NomeIcone,
                rota: { nome: 'formEquipamento' } as Rota,
                ativa: (r: Rota) => r.nome === 'formEquipamento',
              },
            ]
          : []),
        {
          rotulo: 'Catálogo',
          icone: 'explore',
          rota: { nome: 'explorar' },
          ativa: (r) => r.nome === 'explorar' || r.nome === 'perfil',
        },
        {
          rotulo: 'Conta',
          icone: 'manage-accounts',
          rota: { nome: 'conta' },
          ativa: (r) => r.nome === 'conta',
        },
      ]
    : [
        {
          rotulo: 'Início',
          icone: 'home',
          rota: { nome: 'inicio' },
          ativa: (r) => r.nome === 'inicio',
        },
        {
          rotulo: 'Explorar',
          icone: 'explore',
          rota: { nome: 'explorar' },
          ativa: (r) => r.nome === 'explorar' || r.nome === 'perfil',
        },
        {
          rotulo: 'Salvos',
          icone: 'bookmark-border',
          iconeAtivo: 'bookmark',
          rota: { nome: 'salvos' },
          ativa: (r) => r.nome === 'salvos',
          badge: salvos.length,
        },
        {
          rotulo: 'Conta',
          icone: 'person-outline',
          iconeAtivo: 'person',
          rota: { nome: 'conta' },
          ativa: (r) => r.nome === 'conta',
        },
      ];

  return (
    <View style={e.barraInferior}>
      <View style={e.barraInferiorInner}>
        {abas.map((aba) => {
          const ativa = aba.ativa(rota);
          const cor = ativa ? cores.primary : cores.onSurfaceVariant;
          return (
            <Pressable
              key={aba.rotulo}
              onPress={() => {
                if (!ativa) trocarAba(aba.rota);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: ativa }}
              style={({ pressed }) => ({
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                paddingVertical: 4,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <View
                style={{
                  width: 56,
                  height: 30,
                  borderRadius: raio.pilula,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: ativa ? cores.secondaryFixed : 'transparent',
                }}
              >
                <Icone nome={ativa && aba.iconeAtivo ? aba.iconeAtivo : aba.icone} tamanho={22} cor={cor} />
                {aba.badge && aba.badge > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: 1,
                      right: 10,
                      minWidth: 16,
                      height: 16,
                      borderRadius: 8,
                      paddingHorizontal: 4,
                      backgroundColor: cores.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontFamily: fonte.negrito, fontSize: 10, color: cores.onPrimary }}>
                      {aba.badge > 9 ? '9+' : aba.badge}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={[
                  tipo.captionSm,
                  {
                    color: cor,
                    fontFamily: ativa ? fonte.negrito : fonte.medio,
                    letterSpacing: 0.1,
                  },
                ]}
              >
                {aba.rotulo}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// ---------- Botões e controles ----------

export function BotaoIcone({
  icone,
  label,
  onPress,
  variante = 'suave',
  corIcone,
  tamanho = 20,
}: {
  icone: NomeIcone;
  label: string;
  onPress: () => void;
  variante?: 'suave' | 'flutuante' | 'transparente';
  corIcone?: string;
  tamanho?: number;
}) {
  const { cores } = useTema();
  const fundo =
    variante === 'flutuante'
      ? 'rgba(20, 16, 15, 0.56)'
      : variante === 'suave'
        ? cores.surfaceContainerLow
        : 'transparent';
  const cor = corIcone ?? (variante === 'flutuante' ? '#FFFFFF' : cores.onSurface);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: fundo,
        borderWidth: variante === 'suave' ? 1 : 0,
        borderColor: cores.outlineVariant,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Icone nome={icone} tamanho={tamanho} cor={cor} />
    </Pressable>
  );
}

export function Botao({
  texto,
  onPress,
  tipo: variante = 'primario',
  icone,
  desabilitado,
  carregando,
  compacto,
  estilo,
}: {
  texto: string;
  onPress: () => void;
  tipo?: 'primario' | 'pilula' | 'secundario' | 'contorno' | 'perigo' | 'texto';
  icone?: NomeIcone;
  desabilitado?: boolean;
  carregando?: boolean;
  compacto?: boolean;
  estilo?: ViewStyle;
}) {
  const { cores, escuro } = useTema();
  const preenchido = variante === 'primario' || variante === 'pilula' || variante === 'perigo';
  const fundoPerigo = escuro ? cores.errorContainer : cores.error;
  const textoPerigo = escuro ? cores.onErrorContainer : cores.onPrimary;

  const fundo =
    variante === 'perigo'
      ? fundoPerigo
      : variante === 'secundario'
        ? cores.secondaryFixed
        : preenchido
          ? cores.primaryContainer
          : 'transparent';

  const corTexto =
    variante === 'perigo'
      ? textoPerigo
      : variante === 'secundario'
        ? cores.onSecondaryFixed
        : preenchido
          ? '#FFFFFF'
          : variante === 'contorno'
            ? cores.onSurface
            : cores.primary;

  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado || carregando}
      accessibilityRole="button"
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          gap: compacto ? 6 : espaco.base,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: fundo,
          borderRadius: variante === 'pilula' || variante === 'secundario' ? raio.pilula : raio.xl,
          paddingVertical: variante === 'texto' ? 6 : compacto ? 9 : 13,
          paddingHorizontal: variante === 'texto' ? 6 : compacto ? 14 : 20,
          borderWidth: variante === 'contorno' ? 1 : 0,
          borderColor: cores.outlineVariant,
          opacity: pressed || desabilitado || carregando ? 0.68 : 1,
        },
        preenchido && sombra(4),
        estilo,
      ]}
    >
      {carregando ? (
        <ActivityIndicator size="small" color={corTexto} />
      ) : icone ? (
        <Icone nome={icone} tamanho={compacto ? 17 : 19} cor={corTexto} />
      ) : null}
      <Text
        style={[
          compacto ? tipo.caption : tipo.labelMd,
          { color: corTexto, fontFamily: fonte.semi },
        ]}
      >
        {texto}
      </Text>
    </Pressable>
  );
}

export function Campo({
  rotulo,
  dica,
  erro,
  icone,
  ocultavel,
  secureTextEntry,
  ...props
}: TextInputProps & {
  rotulo: string;
  dica?: string;
  erro?: boolean;
  icone?: NomeIcone;
  ocultavel?: boolean;
}) {
  const { cores } = useTema();
  const e = useEstilos();
  const [focado, setFocado] = useState(false);
  const [mostrarTexto, setMostrarTexto] = useState(false);
  const mascarado = ocultavel ? !mostrarTexto : secureTextEntry;

  return (
    <View style={{ gap: 6 }}>
      <Text style={e.rotulo}>{rotulo}</Text>
      <View
        style={[
          e.campo,
          props.multiline && { alignItems: 'flex-start', paddingTop: 4 },
          focado && { borderColor: cores.primary, backgroundColor: cores.surfaceContainerLowest },
          erro && { borderColor: cores.error, borderWidth: 1.5 },
        ]}
      >
        {icone ? (
          <View style={props.multiline ? { paddingTop: 10 } : undefined}>
            <Icone nome={icone} tamanho={19} cor={focado ? cores.primary : cores.outline} />
          </View>
        ) : null}
        <TextInput
          accessibilityLabel={rotulo}
          placeholderTextColor={cores.outline}
          secureTextEntry={mascarado}
          onFocus={(ev) => {
            setFocado(true);
            props.onFocus?.(ev);
          }}
          onBlur={(ev) => {
            setFocado(false);
            props.onBlur?.(ev);
          }}
          style={[
            tipo.bodyMd,
            { flex: 1, color: cores.onSurface, paddingVertical: 12 },
            props.multiline && { minHeight: 88, textAlignVertical: 'top' },
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
          ]}
          {...props}
        />
        {ocultavel ? (
          <Pressable
            onPress={() => setMostrarTexto((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={mostrarTexto ? 'Ocultar senha' : 'Mostrar senha'}
            hitSlop={10}
          >
            <Icone nome={mostrarTexto ? 'visibility-off' : 'visibility'} tamanho={19} cor={cores.outline} />
          </Pressable>
        ) : null}
      </View>
      {dica ? <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{dica}</Text> : null}
    </View>
  );
}

export function CampoBusca({
  valor,
  aoMudar,
  aoEnviar,
  aoLimpar,
  placeholder = 'Buscar museus, monumentos, restaurantes...',
  elevado,
}: {
  valor: string;
  aoMudar: (v: string) => void;
  aoEnviar: () => void;
  aoLimpar?: () => void;
  placeholder?: string;
  elevado?: boolean;
}) {
  const { cores } = useTema();
  const [focado, setFocado] = useState(false);

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.base,
          backgroundColor: cores.surfaceContainerLowest,
          borderRadius: raio.pilula,
          paddingLeft: 16,
          paddingRight: 8,
          borderWidth: 1,
          borderColor: focado ? cores.primary : elevado ? 'transparent' : cores.outlineVariant,
        },
        elevado && sombra(10),
      ]}
    >
      <Icone nome="search" tamanho={20} cor={focado ? cores.primary : cores.onSurfaceVariant} />
      <TextInput
        accessibilityLabel="Termo de busca"
        placeholder={placeholder}
        placeholderTextColor={cores.outline}
        value={valor}
        onChangeText={aoMudar}
        onSubmitEditing={aoEnviar}
        onFocus={() => setFocado(true)}
        onBlur={() => setFocado(false)}
        returnKeyType="search"
        style={[
          tipo.bodyMd,
          { flex: 1, color: cores.onSurface, paddingVertical: 13 },
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
        ]}
      />
      {valor ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Pressable
            onPress={() => {
              aoMudar('');
              aoLimpar?.();
            }}
            accessibilityRole="button"
            accessibilityLabel="Limpar busca"
            hitSlop={8}
            style={{ padding: 6 }}
          >
            <Icone nome="close" tamanho={18} cor={cores.onSurfaceVariant} />
          </Pressable>
          <Pressable
            onPress={aoEnviar}
            accessibilityRole="button"
            accessibilityLabel="Pesquisar"
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: cores.primaryContainer,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icone nome="arrow-forward" tamanho={18} cor="#FFFFFF" />
          </Pressable>
        </View>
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
  compacto,
}: {
  texto: string;
  selecionado?: boolean;
  onPress?: () => void;
  icone?: NomeIcone;
  suave?: boolean;
  compacto?: boolean;
}) {
  const { cores } = useTema();
  const fundo = selecionado
    ? cores.primaryContainer
    : suave
      ? cores.secondaryFixed
      : cores.surfaceContainerLowest;
  const corTexto = selecionado
    ? '#FFFFFF'
    : suave
      ? cores.onSecondaryFixed
      : cores.onSurface;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'checkbox' : undefined}
      accessibilityState={onPress ? { checked: !!selecionado } : undefined}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: compacto ? 12 : 14,
        paddingVertical: compacto ? 6 : 9,
        borderRadius: raio.pilula,
        backgroundColor: fundo,
        borderWidth: selecionado || suave ? 0 : 1,
        borderColor: cores.outlineVariant,
        opacity: pressed ? 0.78 : 1,
      })}
    >
      {icone ? <Icone nome={icone} tamanho={15} cor={corTexto} /> : null}
      <Text style={[compacto ? tipo.caption : tipo.labelMd, { color: corTexto, fontFamily: fonte.semi }]}>
        {texto}
      </Text>
    </Pressable>
  );
}

export function Etiqueta({
  texto,
  cor,
  fundo,
  ponto,
}: {
  texto: string;
  cor?: string;
  fundo?: string;
  ponto?: string;
}) {
  const { cores } = useTema();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: fundo ?? cores.surfaceContainerLow,
        borderRadius: raio.pilula,
        paddingHorizontal: 10,
        paddingVertical: 4,
        alignSelf: 'flex-start',
      }}
    >
      {ponto ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: ponto }} /> : null}
      <Text style={[tipo.captionSm, { color: cor ?? cores.onSurfaceVariant, fontFamily: fonte.negrito }]}>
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
  const paleta: Record<Estado, { cor: string; fundo: string; ponto: string }> = {
    PUBLICADO: { cor: cores.sucesso, fundo: cores.sucessoContainer, ponto: cores.sucesso },
    PENDENTE: { cor: cores.aviso, fundo: cores.avisoContainer, ponto: cores.aviso },
    INATIVO: { cor: cores.onSurfaceVariant, fundo: cores.surfaceContainerHigh, ponto: cores.outline },
    ARQUIVADO: { cor: cores.onSurfaceVariant, fundo: cores.surfaceContainer, ponto: cores.outline },
  };
  return <Etiqueta texto={rotuloEstado[estado]} {...paleta[estado]} />;
}

// ---------- Seções, listas e feedback ----------

export function CabecalhoSecao({
  titulo,
  subtitulo,
  acaoTexto,
  onAcao,
}: {
  titulo: string;
  subtitulo?: string;
  acaoTexto?: string;
  onAcao?: () => void;
}) {
  const { cores } = useTema();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: espaco.sm }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>{titulo}</Text>
        {subtitulo ? <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{subtitulo}</Text> : null}
      </View>
      {acaoTexto && onAcao ? (
        <Pressable
          onPress={onAcao}
          accessibilityRole="link"
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 2,
            paddingVertical: 4,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text style={[tipo.labelMd, { color: cores.primary }]}>{acaoTexto}</Text>
          <Icone nome="chevron-right" tamanho={18} cor={cores.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function SecaoFormulario({
  passo,
  titulo,
  subtitulo,
  children,
}: {
  passo?: string;
  titulo: string;
  subtitulo?: string;
  children: ReactNode;
}) {
  const { cores } = useTema();
  return (
    <Cartao estilo={{ gap: espaco.stack }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.sm }}>
        {passo ? (
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: cores.secondaryFixed,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={[tipo.caption, { color: cores.primary, fontFamily: fonte.negrito }]}>{passo}</Text>
          </View>
        ) : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[tipo.titleMd, { color: cores.onSurface }]}>{titulo}</Text>
          {subtitulo ? <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{subtitulo}</Text> : null}
        </View>
      </View>
      {children}
    </Cartao>
  );
}

export function ItemLista({
  icone,
  titulo,
  subtitulo,
  direita,
  onPress,
  semBorda,
  destaque,
}: {
  icone: NomeIcone;
  titulo: string;
  subtitulo?: string;
  direita?: ReactNode;
  onPress?: () => void;
  semBorda?: boolean;
  destaque?: boolean;
}) {
  const { cores } = useTema();
  const conteudo = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: espaco.sm,
        paddingVertical: 14,
        paddingHorizontal: espaco.margem,
        borderBottomWidth: semBorda ? 0 : 1,
        borderBottomColor: cores.outlineVariant,
      }}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          backgroundColor: destaque ? cores.secondaryFixed : cores.surfaceContainerLow,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icone nome={icone} tamanho={20} cor={destaque ? cores.primary : cores.onSurfaceVariant} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[tipo.labelMd, { color: cores.onSurface }]}>{titulo}</Text>
        {subtitulo ? <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{subtitulo}</Text> : null}
      </View>
      {direita ?? (onPress ? <Icone nome="chevron-right" tamanho={20} cor={cores.outline} /> : null)}
    </View>
  );

  if (!onPress) return conteudo;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}>
      {conteudo}
    </Pressable>
  );
}

export function Interruptor({ ativo, onAlternar, label }: { ativo: boolean; onAlternar: () => void; label: string }) {
  const { cores } = useTema();
  return (
    <Pressable
      onPress={onAlternar}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: ativo }}
      style={{
        width: 48,
        height: 28,
        borderRadius: 14,
        padding: 3,
        backgroundColor: ativo ? cores.primaryContainer : cores.surfaceContainerHighest,
        justifyContent: 'center',
        alignItems: ativo ? 'flex-end' : 'flex-start',
      }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: '#FFFFFF',
          ...sombra(3),
        }}
      />
    </Pressable>
  );
}

export function EstadoVazio({
  icone,
  titulo,
  descricao,
  acaoTexto,
  onAcao,
}: {
  icone: NomeIcone;
  titulo: string;
  descricao: string;
  acaoTexto?: string;
  onAcao?: () => void;
}) {
  const { cores } = useTema();
  return (
    <Cartao estilo={{ alignItems: 'center', paddingVertical: 32, paddingHorizontal: espaco.md, gap: espaco.sm }}>
      <View
        style={{
          width: 60,
          height: 60,
          borderRadius: 30,
          backgroundColor: cores.secondaryFixed,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
        }}
      >
        <Icone nome={icone} tamanho={28} cor={cores.primary} />
      </View>
      <Text style={[tipo.titleMd, { color: cores.onSurface, textAlign: 'center' }]}>{titulo}</Text>
      <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant, textAlign: 'center', maxWidth: 340 }]}>
        {descricao}
      </Text>
      {acaoTexto && onAcao ? (
        <View style={{ marginTop: espaco.base }}>
          <Botao texto={acaoTexto} tipo="pilula" onPress={onAcao} />
        </View>
      ) : null}
    </Cartao>
  );
}

// Mostra o erro da API com o código (E1, E2...) e a regra do modelo do TP1.
export function MensagemErro({ erro }: { erro: unknown }) {
  const { cores } = useTema();
  const e = useEstilos();
  if (!erro) return null;
  const corpo =
    erro instanceof ApiError
      ? erro.corpo
      : { message: String((erro as Error)?.message ?? erro), action: undefined };
  const ref = erro instanceof ApiError ? [erro.corpo.codigo, erro.corpo.regra].filter(Boolean).join(' · ') : '';

  return (
    <View
      style={[
        e.faixa,
        {
          backgroundColor: cores.errorContainer,
          borderWidth: 1,
          borderColor: 'rgba(186, 26, 26, 0.2)',
        },
      ]}
      accessibilityRole="alert"
    >
      <Icone nome="error-outline" tamanho={20} cor={cores.onErrorContainer} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[tipo.labelMd, { color: cores.onErrorContainer }]}>{corpo.message}</Text>
        {corpo.action ? <Text style={[tipo.bodyMd, { color: cores.onErrorContainer }]}>{corpo.action}</Text> : null}
        {ref ? (
          <Text style={[tipo.captionSm, { color: cores.onErrorContainer, fontFamily: fonte.negrito, marginTop: 2 }]}>
            {ref}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function Aviso({ texto, icone = 'info-outline' }: { texto: string; icone?: NomeIcone }) {
  const { cores } = useTema();
  const e = useEstilos();
  return (
    <View style={[e.faixa, { backgroundColor: cores.avisoContainer }]}>
      <Icone nome={icone} tamanho={19} cor={cores.aviso} />
      <Text style={[tipo.bodyMd, { color: cores.aviso, flex: 1 }]}>{texto}</Text>
    </View>
  );
}

export function Carregando() {
  const { cores } = useTema();
  return <ActivityIndicator color={cores.primary} style={{ marginVertical: espaco.md }} />;
}

export function Cartao({
  children,
  onPress,
  estilo,
}: {
  children: ReactNode;
  onPress?: () => void;
  estilo?: ViewStyle;
}) {
  const e = useEstilos();
  if (!onPress) return <View style={[e.cartao, estilo]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [e.cartao, estilo, pressed && { opacity: 0.9 }]}
    >
      {children}
    </Pressable>
  );
}

export function CartaoInfo({
  icone,
  rotulo,
  valor,
}: {
  icone: NomeIcone;
  rotulo: string;
  valor?: string | null;
}) {
  const { cores } = useTema();
  const e = useEstilos();
  if (!valor) return null;
  return (
    <View style={e.cartaoInfo}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icone nome={icone} tamanho={17} cor={cores.primary} />
        <Text style={[tipo.captionSm, { color: cores.onSurfaceVariant, fontFamily: fonte.negrito }]}>
          {rotulo.toUpperCase()}
        </Text>
      </View>
      <Text style={[tipo.labelMd, { color: cores.onSurface }]}>{valor}</Text>
    </View>
  );
}

export function Confirmacao({
  visivel,
  titulo,
  mensagem,
  textoConfirmar,
  varianteConfirmar = 'perigo',
  onConfirmar,
  onCancelar,
}: {
  visivel: boolean;
  titulo: string;
  mensagem: string;
  textoConfirmar: string;
  varianteConfirmar?: 'primario' | 'perigo';
  onConfirmar: () => void;
  onCancelar: () => void;
}) {
  const { cores } = useTema();
  const e = useEstilos();
  return (
    <Modal transparent visible={visivel} animationType="fade" onRequestClose={onCancelar}>
      <View style={{ flex: 1, backgroundColor: cores.scrim, justifyContent: 'center', padding: espaco.md }}>
        <View
          style={[
            e.cartao,
            { gap: espaco.sm, maxWidth: 440, width: '100%', alignSelf: 'center', padding: espaco.md },
          ]}
        >
          <Text style={e.subtitulo}>{titulo}</Text>
          <Text style={e.texto}>{mensagem}</Text>
          <View style={{ flexDirection: 'row', gap: espaco.sm, justifyContent: 'flex-end', marginTop: espaco.base }}>
            <Botao texto="Cancelar" tipo="contorno" compacto onPress={onCancelar} />
            <Botao texto={textoConfirmar} tipo={varianteConfirmar} compacto onPress={onConfirmar} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function sombra(nivel: number): ViewStyle {
  return Platform.select({
    web: { boxShadow: `0 ${Math.round(nivel / 2)}px ${nivel * 2}px rgba(24, 16, 14, 0.08)` } as ViewStyle,
    default: {
      shadowColor: '#18100E',
      shadowOpacity: 0.09,
      shadowRadius: nivel,
      shadowOffset: { width: 0, height: Math.round(nivel / 2) },
      elevation: Math.max(1, Math.round(nivel / 2)),
    },
  }) as ViewStyle;
}

function criarEstilos(c: Cores) {
  return StyleSheet.create({
    tela: { flex: 1, backgroundColor: c.background },
    cabecalhoInterno: {
      paddingTop: TOPO_SEGURO,
      paddingBottom: 12,
      paddingHorizontal: espaco.margem,
      backgroundColor: c.surfaceContainerLowest,
      borderBottomWidth: 1,
      borderBottomColor: c.outlineVariant,
    },
    cabecalhoInternoInner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.sm,
      maxWidth: 760,
      width: '100%',
      alignSelf: 'center',
    },
    cabecalhoFixo: {
      backgroundColor: c.background,
      borderBottomWidth: 1,
      borderBottomColor: c.outlineVariant,
    },
    conteudo: {
      padding: espaco.container,
      gap: espaco.stack,
      maxWidth: 760,
      width: '100%',
      alignSelf: 'center',
    },
    eyebrow: { ...tipo.captionSm, fontFamily: fonte.negrito, color: c.primary, letterSpacing: 1.2 },
    titulo: { ...tipo.headlineLg, color: c.onSurface },
    subtitulo: { ...tipo.headlineMd, color: c.onSurface },
    texto: { ...tipo.bodyMd, color: c.onSurfaceVariant },
    rotulo: { ...tipo.labelMd, color: c.onSurface },
    campo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.base,
      backgroundColor: c.surfaceContainerLow,
      borderRadius: raio.xl,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: c.outlineVariant,
    },
    cartao: {
      backgroundColor: c.surfaceContainerLowest,
      borderRadius: raio.card,
      padding: espaco.margem,
      gap: espaco.sm,
      borderWidth: 1,
      borderColor: c.outlineVariant,
      ...sombra(5),
    },
    cartaoInfo: {
      flexBasis: '46%',
      flexGrow: 1,
      backgroundColor: c.surfaceContainerLowest,
      borderRadius: raio.xl,
      padding: 14,
      gap: 6,
      borderWidth: 1,
      borderColor: c.outlineVariant,
    },
    faixa: {
      flexDirection: 'row',
      gap: espaco.sm,
      padding: 14,
      borderRadius: raio.xl,
      alignItems: 'flex-start',
    },
    rodape: {
      backgroundColor: c.surfaceContainerLowest,
      borderTopWidth: 1,
      borderTopColor: c.outlineVariant,
      paddingHorizontal: espaco.container,
      paddingTop: 12,
      paddingBottom: Platform.OS === 'ios' ? 28 : 14,
    },
    barraInferior: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: c.surfaceContainerLowest,
      borderTopWidth: 1,
      borderTopColor: c.outlineVariant,
      paddingTop: 6,
      paddingBottom: Platform.OS === 'ios' ? 24 : 8,
      ...sombra(10),
    },
    barraInferiorInner: {
      flexDirection: 'row',
      maxWidth: 760,
      width: '100%',
      alignSelf: 'center',
      paddingHorizontal: espaco.base,
    },
  });
}
