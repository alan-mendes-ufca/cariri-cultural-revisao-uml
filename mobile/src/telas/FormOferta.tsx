// UC-044 (cadastrar) e UC-045 (editar) oferta.
import { useState } from 'react';
import { Text } from 'react-native';
import { api, ApiError, Oferta, PerfilLocal } from '../api';
import { Aviso, Botao, Campo, estilos, MensagemErro, Tela } from '../componentes';
import { useApp } from '../navegacao';

function hojeMais(dias: number) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function FormOferta({ estabelecimento, oferta }: { estabelecimento: PerfilLocal; oferta?: Oferta }) {
  const { sessao, voltar } = useApp();
  const [dados, setDados] = useState({
    titulo: oferta?.titulo ?? '',
    descricao: oferta?.descricao ?? '',
    responsavel: oferta?.responsavel ?? '',
    inicioValidade: oferta?.inicio_validade ?? hojeMais(0),
    fimValidade: oferta?.fim_validade ?? hojeMais(30),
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
      <Tela titulo={salva.estado === 'PUBLICADO' ? 'Oferta publicada' : 'Oferta salva como pendente'}>
        <Text style={estilos.texto}>“{salva.titulo}” foi salva e registrada na auditoria.</Text>
        {salva.estado === 'PENDENTE' && (
          <Aviso texto={`Fora da exibição pública até resolver: ${salva.pendencias?.join(', ')}.`} />
        )}
        <Botao texto="Voltar às ofertas" onPress={voltar} />
      </Tela>
    );
  }

  return (
    <Tela titulo={oferta ? 'Editar oferta' : 'Cadastrar oferta'}>
      <Text style={estilos.texto}>{estabelecimento.nome}</Text>
      <Campo rotulo="Título *" value={dados.titulo} onChangeText={alterar('titulo')} erro={camposComErro.includes('titulo')} />
      <Campo rotulo="Descrição" value={dados.descricao} onChangeText={alterar('descricao')} multiline />
      <Campo rotulo="Responsável" value={dados.responsavel} onChangeText={alterar('responsavel')} />
      <Campo
        rotulo="Início da validade (AAAA-MM-DD) *"
        value={dados.inicioValidade}
        onChangeText={alterar('inicioValidade')}
        erro={camposComErro.includes('inicioValidade')}
      />
      <Campo
        rotulo="Fim da validade (AAAA-MM-DD) *"
        value={dados.fimValidade}
        onChangeText={alterar('fimValidade')}
        erro={camposComErro.includes('fimValidade')}
      />
      <Text style={[estilos.texto, { fontSize: 13 }]}>
        Para publicar: título, descrição, responsável, período de validade e estabelecimento ativo (RN-069).
      </Text>
      <MensagemErro erro={erro} />
      <Botao texto="Salvar" onPress={salvar} />
      <Botao texto="Cancelar" tipo="secundario" onPress={voltar} />
    </Tela>
  );
}
