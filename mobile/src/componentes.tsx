import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { ApiError, Estado } from './api';
import { useApp } from './navegacao';

export const cores = {
  fundo: '#F7F1E8',
  papel: '#FFFDF9',
  tinta: '#2B1D14',
  suave: '#6B5646',
  linha: '#E3D5C1',
  terracota: '#A8461F',
  verde: '#2F6B5E',
  ambar: '#B7791F',
  cinza: '#7A7069',
  erroFundo: '#FBE3DA',
};

export function Tela({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  const { podeVoltar, voltar } = useApp();
  return (
    <View style={estilos.tela}>
      <View style={estilos.topo}>
        {podeVoltar ? (
          <Pressable onPress={voltar} accessibilityRole="button" accessibilityLabel="Voltar" style={estilos.voltar}>
            <Text style={estilos.voltarTexto}>‹ Voltar</Text>
          </Pressable>
        ) : (
          <Text style={estilos.marca}>Cariri Cultural</Text>
        )}
        {acao}
      </View>
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        <Text style={estilos.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        {children}
      </ScrollView>
    </View>
  );
}

export function Botao({
  texto,
  onPress,
  tipo = 'primario',
  desabilitado,
}: {
  texto: string;
  onPress: () => void;
  tipo?: 'primario' | 'secundario' | 'perigo';
  desabilitado?: boolean;
}) {
  const estilo = tipo === 'primario' ? estilos.botaoPrimario : tipo === 'perigo' ? estilos.botaoPerigo : estilos.botaoSecundario;
  const textoEstilo = tipo === 'secundario' ? estilos.botaoTextoSecundario : estilos.botaoTexto;
  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado}
      accessibilityRole="button"
      style={({ pressed }) => [estilos.botao, estilo, (pressed || desabilitado) && { opacity: 0.6 }]}
    >
      <Text style={textoEstilo}>{texto}</Text>
    </Pressable>
  );
}

export function Campo({ rotulo, erro, ...props }: TextInputProps & { rotulo: string; erro?: boolean }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <TextInput
        accessibilityLabel={rotulo}
        placeholderTextColor={cores.cinza}
        style={[estilos.campo, props.multiline && { minHeight: 80, textAlignVertical: 'top' }, erro && estilos.campoErro]}
        {...props}
      />
    </View>
  );
}

const corEstado: Record<Estado, string> = {
  PUBLICADO: cores.verde,
  PENDENTE: cores.ambar,
  INATIVO: cores.cinza,
  ARQUIVADO: cores.suave,
};

export function SeloEstado({ estado }: { estado: Estado }) {
  return (
    <View style={[estilos.selo, { borderColor: corEstado[estado] }]}>
      <Text style={[estilos.seloTexto, { color: corEstado[estado] }]}>{estado}</Text>
    </View>
  );
}

// Mostra o erro da API com o fluxo (E1, E2...) e a regra, para ligar a tela ao modelo.
export function MensagemErro({ erro }: { erro: unknown }) {
  if (!erro) return null;
  const corpo =
    erro instanceof ApiError ? erro.corpo : { message: String((erro as Error)?.message ?? erro), action: undefined };
  const ref = erro instanceof ApiError ? [erro.corpo.codigo, erro.corpo.regra].filter(Boolean).join(' · ') : '';
  return (
    <View style={estilos.erro} accessibilityRole="alert">
      <Text style={estilos.erroTitulo}>{corpo.message}</Text>
      {corpo.action ? <Text style={estilos.erroTexto}>{corpo.action}</Text> : null}
      {ref ? <Text style={estilos.erroRef}>{ref}</Text> : null}
    </View>
  );
}

export function Aviso({ texto }: { texto: string }) {
  return (
    <View style={estilos.aviso}>
      <Text style={estilos.avisoTexto}>{texto}</Text>
    </View>
  );
}

export function Carregando() {
  return <ActivityIndicator color={cores.terracota} style={{ marginVertical: 24 }} />;
}

export function Cartao({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  if (!onPress) return <View style={estilos.cartao}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [estilos.cartao, pressed && { opacity: 0.8 }]}>
      {children}
    </Pressable>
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
  return (
    <Modal transparent visible={visivel} animationType="fade" onRequestClose={onCancelar}>
      <View style={estilos.modalFundo}>
        <View style={estilos.modal}>
          <Text style={estilos.subtitulo}>{titulo}</Text>
          <Text style={estilos.texto}>{mensagem}</Text>
          <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'flex-end' }}>
            <Botao texto="Cancelar" tipo="secundario" onPress={onCancelar} />
            <Botao texto={textoConfirmar} tipo="perigo" onPress={onConfirmar} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  topo: {
    paddingTop: 48,
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: cores.tinta,
  },
  marca: { color: '#F7F1E8', fontSize: 18, fontWeight: '700' },
  voltar: { paddingVertical: 6 },
  voltarTexto: { color: '#F7F1E8', fontSize: 16 },
  conteudo: { padding: 20, gap: 14, maxWidth: 720, width: '100%', alignSelf: 'center' },
  titulo: { fontSize: 26, fontWeight: '700', color: cores.tinta },
  subtitulo: { fontSize: 18, fontWeight: '700', color: cores.tinta },
  texto: { fontSize: 15, color: cores.suave, lineHeight: 21 },
  rotulo: { fontSize: 13, fontWeight: '600', color: cores.tinta },
  campo: {
    borderWidth: 1,
    borderColor: cores.linha,
    backgroundColor: cores.papel,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: cores.tinta,
  },
  campoErro: { borderColor: cores.terracota, borderWidth: 2 },
  botao: { borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  botaoPrimario: { backgroundColor: cores.terracota },
  botaoPerigo: { backgroundColor: '#8E2C14' },
  botaoSecundario: { backgroundColor: 'transparent', borderWidth: 1, borderColor: cores.terracota },
  botaoTexto: { color: '#FFFDF9', fontWeight: '700', fontSize: 15 },
  botaoTextoSecundario: { color: cores.terracota, fontWeight: '700', fontSize: 15 },
  selo: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' },
  seloTexto: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  erro: { backgroundColor: cores.erroFundo, borderLeftWidth: 4, borderLeftColor: cores.terracota, padding: 12, borderRadius: 8, gap: 4 },
  erroTitulo: { color: cores.tinta, fontWeight: '700', fontSize: 15 },
  erroTexto: { color: cores.tinta, fontSize: 14 },
  erroRef: { color: cores.terracota, fontSize: 12, fontWeight: '700' },
  aviso: { backgroundColor: '#FFF4DB', borderLeftWidth: 4, borderLeftColor: cores.ambar, padding: 12, borderRadius: 8 },
  avisoTexto: { color: cores.tinta, fontSize: 14 },
  cartao: { backgroundColor: cores.papel, borderRadius: 14, padding: 14, gap: 6, borderWidth: 1, borderColor: cores.linha },
  modalFundo: { flex: 1, backgroundColor: 'rgba(43,29,20,0.5)', justifyContent: 'center', padding: 24 },
  modal: { backgroundColor: cores.papel, borderRadius: 14, padding: 20, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' },
});
