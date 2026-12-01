// UC-044 (cadastrar) e UC-045 (editar) oferta, organizado em seções claras.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { api, ApiError, Oferta, PerfilLocal } from '../api';
import {
  Aviso,
  Botao,
  Campo,
  Cartao,
  Icone,
  MensagemErro,
  SecaoFormulario,
  SeloEstado,
  Tela,
} from '../componentes';
import { useApp } from '../navegacao';
import { espaco, tipo, useTema } from '../tema';
import { hojeIso } from '../visual';

export default function FormOferta({
  estabelecimento,
  oferta,
}: {
  estabelecimento: PerfilLocal;
  oferta?: Oferta;
}) {
  const { sessao, voltar } = useApp();
  const { cores } = useTema();
  const [dados, setDados] = useState({
    titulo: oferta?.titulo ?? '',
    descricao: oferta?.descricao ?? '',
    responsavel: oferta?.responsavel ?? '',
    inicioValidade: oferta?.inicio_validade ?? hojeIso(0),
    fimValidade: oferta?.fim_validade ?? hojeIso(30),
  });
  const [erro, setErro] = useState<unknown>(null);
  const [salvando, setSalvando] = useState(false);
  const [salva, setSalva] = useState<Oferta | null>(null);

  const alterar = (campo: keyof typeof dados) => (valor: string) =>
    setDados((d) => ({ ...d, [campo]: valor }));
  const camposComErro = erro instanceof ApiError ? erro.corpo.campos ?? [] : [];

  async function salvar() {
    setErro(null);
    setSalvando(true);
    try {
      setSalva(
        oferta
          ? await api.editarOferta(sessao!.token, oferta.id, dados)
          : await api.criarOferta(sessao!.token, estabelecimento.id, dados),
      );
    } catch (e) {
      setErro(e);
    } finally {
      setSalvando(false);
    }
  }

  if (salva) {
    const publicada = salva.estado === 'PUBLICADO';
    return (
      <Tela modo="interna" tituloCabecalho="Oferta salva" subtituloCabecalho={estabelecimento.nome}>
        <Cartao estilo={{ alignItems: 'center', padding: espaco.md, gap: espaco.sm }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: publicada ? cores.sucessoContainer : cores.avisoContainer,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icone
              nome={publicada ? 'check-circle' : 'schedule'}
              tamanho={34}
              cor={publicada ? cores.sucesso : cores.aviso}
            />
          </View>
          <SeloEstado estado={salva.estado} />
          <Text style={[tipo.headlineMd, { color: cores.onSurface, textAlign: 'center' }]}>
            {publicada ? 'Oferta publicada' : 'Oferta salva como pendente'}
          </Text>
          <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant, textAlign: 'center' }]}>
            “{salva.titulo}” foi salva e registrada na auditoria.
          </Text>
        </Cartao>

        {!publicada ? (
          <Aviso texto={`Fora da exibição pública até resolver: ${salva.pendencias?.join(', ')}.`} />
        ) : null}

        <Botao texto="Voltar às ofertas" icone="arrow-back" onPress={voltar} />
      </Tela>
    );
  }

  const rodape = (
    <View
      style={{
        maxWidth: 720,
        width: '100%',
        alignSelf: 'center',
        flexDirection: 'row',
        gap: espaco.sm,
      }}
    >
      <Botao texto="Cancelar" tipo="contorno" onPress={voltar} estilo={{ flex: 1 }} />
      <Botao
        texto={salvando ? 'Salvando…' : 'Salvar oferta'}
        icone="save"
        onPress={salvar}
        carregando={salvando}
        estilo={{ flex: 2 }}
      />
    </View>
  );

  return (
    <Tela
      modo="interna"
      tituloCabecalho={oferta ? 'Editar oferta' : 'Nova oferta'}
      subtituloCabecalho={estabelecimento.nome}
      rodape={rodape}
    >
      <SecaoFormulario
        passo="1"
        titulo="Detalhes da oferta"
        subtitulo="Informe o que está sendo divulgado e quem responde pela oferta."
      >
        <Campo
          rotulo="Título *"
          placeholder="Ex.: Almoço regional de domingo"
          value={dados.titulo}
          onChangeText={alterar('titulo')}
          erro={camposComErro.includes('titulo')}
        />
        <Campo
          rotulo="Descrição"
          placeholder="Detalhes, condições ou pratos participantes..."
          value={dados.descricao}
          onChangeText={alterar('descricao')}
          multiline
        />
        <Campo
          rotulo="Responsável"
          icone="person-outline"
          placeholder="Nome de quem responde pela oferta"
          value={dados.responsavel}
          onChangeText={alterar('responsavel')}
        />
      </SecaoFormulario>

      <SecaoFormulario
        passo="2"
        titulo="Período de validade"
        subtitulo="Defina quando a oferta fica vigente no perfil do estabelecimento."
      >
        <View style={{ flexDirection: 'row', gap: espaco.sm }}>
          <View style={{ flex: 1 }}>
            <Campo
              rotulo="Início (AAAA-MM-DD) *"
              icone="event"
              value={dados.inicioValidade}
              onChangeText={alterar('inicioValidade')}
              erro={camposComErro.includes('inicioValidade')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Campo
              rotulo="Fim (AAAA-MM-DD) *"
              icone="event"
              value={dados.fimValidade}
              onChangeText={alterar('fimValidade')}
              erro={camposComErro.includes('fimValidade')}
            />
          </View>
        </View>
        <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
          Para publicar: título, descrição, responsável, período válido e estabelecimento ativo (RN-069).
        </Text>
      </SecaoFormulario>

      <MensagemErro erro={erro} />
    </Tela>
  );
}
