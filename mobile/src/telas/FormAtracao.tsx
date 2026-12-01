// UC-039 (cadastrar) e UC-040 (editar) atração, organizado em seções claras.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { api, ApiError, Atracao, PerfilLocal } from '../api';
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

export default function FormAtracao({
  equipamento,
  atracao,
}: {
  equipamento: PerfilLocal;
  atracao?: Atracao;
}) {
  const { sessao, voltar } = useApp();
  const { cores } = useTema();
  const [dados, setDados] = useState({
    titulo: atracao?.titulo ?? '',
    descricao: atracao?.descricao ?? '',
    horariosVisitacao: atracao?.horarios_visitacao ?? '',
    localizacao: atracao?.localizacao ?? '',
    valorIngresso: atracao?.valor_ingresso == null ? '' : String(atracao.valor_ingresso),
    acessibilidade: atracao?.acessibilidade ?? '',
    adequacaoInfantil: atracao?.adequacao_infantil ?? '',
    segurancaEntorno: atracao?.seguranca_entorno ?? '',
    contato: atracao?.contato ?? '',
  });
  const [erro, setErro] = useState<unknown>(null);
  const [salvando, setSalvando] = useState(false);
  const [salva, setSalva] = useState<Atracao | null>(null);

  const alterar = (campo: keyof typeof dados) => (valor: string) =>
    setDados((d) => ({ ...d, [campo]: valor }));
  const camposComErro = erro instanceof ApiError ? erro.corpo.campos ?? [] : [];

  async function salvar() {
    setErro(null);
    setSalvando(true);
    try {
      setSalva(
        atracao
          ? await api.editarAtracao(sessao!.token, atracao.id, dados)
          : await api.criarAtracao(sessao!.token, equipamento.id, dados),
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
      <Tela modo="interna" tituloCabecalho="Atração salva" subtituloCabecalho={equipamento.nome}>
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
            {publicada ? 'Atração publicada' : 'Atração salva como pendente'}
          </Text>
          <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant, textAlign: 'center' }]}>
            “{salva.titulo}” foi salva e a operação ficou registrada na auditoria.
          </Text>
        </Cartao>

        {!publicada ? (
          // A1 do UC-039: informa o que falta para publicar.
          <Aviso texto={`Fora da exibição pública até completar: ${salva.pendencias?.join(', ')}.`} />
        ) : null}

        <Botao texto="Voltar às atrações" icone="arrow-back" onPress={voltar} />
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
      {/* A2: cancelar encerra o fluxo sem salvar */}
      <Botao texto="Cancelar" tipo="contorno" onPress={voltar} estilo={{ flex: 1 }} />
      <Botao
        texto={salvando ? 'Salvando…' : 'Salvar atração'}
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
      tituloCabecalho={atracao ? 'Editar atração' : 'Nova atração'}
      subtituloCabecalho={equipamento.nome}
      rodape={rodape}
    >
      <SecaoFormulario
        passo="1"
        titulo="Informações principais"
        subtitulo="Título e descrição visíveis no perfil do equipamento."
      >
        <Campo
          rotulo="Título *"
          placeholder="Ex.: Exposição de fósseis da Chapada"
          value={dados.titulo}
          onChangeText={alterar('titulo')}
          erro={camposComErro.includes('titulo')}
        />
        <Campo
          rotulo="Descrição *"
          placeholder="Descreva a experiência, acervo ou atividade..."
          value={dados.descricao}
          onChangeText={alterar('descricao')}
          multiline
          erro={camposComErro.includes('descricao')}
        />
      </SecaoFormulario>

      <SecaoFormulario
        passo="2"
        titulo="Visitação e local"
        subtitulo="Horários, localização interna e valor de ingresso."
      >
        <Campo
          rotulo="Horários de visitação"
          icone="schedule"
          placeholder="Ex.: Terça a sábado, 9h às 16h"
          value={dados.horariosVisitacao}
          onChangeText={alterar('horariosVisitacao')}
          erro={camposComErro.includes('horariosVisitacao')}
        />
        <Campo
          rotulo="Localização"
          icone="place"
          placeholder="Ex.: Sala 2, térreo"
          value={dados.localizacao}
          onChangeText={alterar('localizacao')}
          erro={camposComErro.includes('localizacao')}
        />
        <Campo
          rotulo="Valor do ingresso (R$)"
          dica="Deixe vazio se não informado ou informe 0 para gratuito."
          icone="payments"
          keyboardType="decimal-pad"
          value={dados.valorIngresso}
          onChangeText={alterar('valorIngresso')}
          erro={camposComErro.includes('valorIngresso')}
        />
      </SecaoFormulario>

      <SecaoFormulario
        passo="3"
        titulo="Público, segurança e contato"
        subtitulo="Informações complementares úteis antes da visita."
      >
        <Campo
          rotulo="Acessibilidade"
          icone="accessible"
          value={dados.acessibilidade}
          onChangeText={alterar('acessibilidade')}
          erro={camposComErro.includes('acessibilidade')}
        />
        <Campo
          rotulo="Adequação infantil"
          icone="child-care"
          value={dados.adequacaoInfantil}
          onChangeText={alterar('adequacaoInfantil')}
          erro={camposComErro.includes('adequacaoInfantil')}
        />
        <Campo
          rotulo="Segurança do entorno"
          icone="verified-user"
          value={dados.segurancaEntorno}
          onChangeText={alterar('segurancaEntorno')}
          erro={camposComErro.includes('segurancaEntorno')}
        />
        <Campo
          rotulo="Contato"
          icone="call"
          value={dados.contato}
          onChangeText={alterar('contato')}
          erro={camposComErro.includes('contato')}
        />
      </SecaoFormulario>

      <MensagemErro erro={erro} />
    </Tela>
  );
}
