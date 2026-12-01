// UC-044 (cadastrar) e UC-045 (editar) oferta.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { api, ApiError, Oferta, PerfilLocal } from '../api';
import { Aviso, Botao, Campo, Cartao, MensagemErro, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, tipo, useTema } from '../tema';
import { hojeIso } from '../visual';

export default function FormOferta({ estabelecimento, oferta }: { estabelecimento: PerfilLocal; oferta?: Oferta }) {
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
  const [salva, setSalva] = useState<Oferta | null>(null);

  const alterar = (campo: keyof typeof dados) => (valor: string) => setDados((d) => ({ ...d, [campo]: valor }));
  const camposComErro = erro instanceof ApiError ? erro.corpo.campos ?? [] : [];

  async function salvar() {
    setErro(null);
    try {
      setSalva(
        oferta
          ? await api.editarOferta(sessao!.token, oferta.id, dados)
          : await api.criarOferta(sessao!.token, estabelecimento.id, dados),
      );
    } catch (e) {
      setErro(e);
    }
  }

  if (salva) {
    return (
      <Tela
        titulo={salva.estado === 'PUBLICADO' ? 'Oferta publicada' : 'Oferta salva como pendente'}
        subtitulo={`“${salva.titulo}” foi salva e registrada na auditoria.`}
      >
        {salva.estado === 'PENDENTE' && <Aviso texto={`Fora da exibição pública até resolver: ${salva.pendencias?.join(', ')}.`} />}
        <Botao texto="Voltar às ofertas" icone="arrow-back" onPress={voltar} />
      </Tela>
    );
  }

  return (
    <Tela eyebrow={estabelecimento.nome.toUpperCase()} titulo={oferta ? 'Editar oferta' : 'Nova oferta'}>
      <Cartao estilo={{ gap: espaco.stack }}>
        <Campo rotulo="Título *" value={dados.titulo} onChangeText={alterar('titulo')} erro={camposComErro.includes('titulo')} />
        <Campo rotulo="Descrição" value={dados.descricao} onChangeText={alterar('descricao')} multiline />
        <Campo rotulo="Responsável" icone="person-outline" value={dados.responsavel} onChangeText={alterar('responsavel')} />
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
          Para publicar: título, descrição, responsável, período de validade e estabelecimento ativo (RN-069).
        </Text>
      </Cartao>
      <MensagemErro erro={erro} />
      <Botao texto="Salvar alterações" icone="save" onPress={salvar} />
      <Botao texto="Cancelar" tipo="contorno" onPress={voltar} />
    </Tela>
  );
}
