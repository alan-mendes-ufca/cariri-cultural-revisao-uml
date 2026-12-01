// Lista de atrações do equipamento (visão do administrador) e remoção (UC-041).
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api, Atracao, PerfilLocal } from '../api';
import { Botao, Carregando, Cartao, Confirmacao, estilos, MensagemErro, SeloEstado, Tela } from '../componentes';
import { useApp } from '../navegacao';

export default function Atracoes({ equipamento }: { equipamento: PerfilLocal }) {
  const { sessao, ir, rota } = useApp();
  const [atracoes, setAtracoes] = useState<Atracao[] | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [remover, setRemover] = useState<Atracao | null>(null);

  const carregar = useCallback(async () => {
    try {
      setAtracoes(await api.atracoes(sessao!.token, equipamento.id));
    } catch (e) {
      setErro(e);
    }
  }, [sessao, equipamento.id]);

  useEffect(() => {
    if (rota.nome === 'atracoes') carregar();
  }, [carregar, rota]);

  async function confirmarRemocao() {
    if (!remover) return;
    setErro(null);
    try {
      await api.removerAtracao(sessao!.token, remover.id);
      await carregar();
    } catch (e) {
      setErro(e);
    } finally {
      setRemover(null);
    }
  }

  return (
    <Tela titulo={`Atrações · ${equipamento.nome}`}>
      <Botao texto="Cadastrar atração" onPress={() => ir({ nome: 'formAtracao', equipamento })} />
      <MensagemErro erro={erro} />
      {!atracoes && !erro && <Carregando />}
      {atracoes?.length === 0 && <Text style={estilos.texto}>Nenhuma atração cadastrada.</Text>}
      {atracoes?.map((a) => (
        <Cartao key={a.id}>
          <Text style={estilos.subtitulo}>{a.titulo}</Text>
          <SeloEstado estado={a.estado} />
          <Text style={estilos.texto}>{a.descricao}</Text>
          {a.estado === 'PENDENTE' && a.pendencias?.length ? (
            <Text style={estilos.texto}>Falta para publicar: {a.pendencias.join(', ')}.</Text>
          ) : null}
          {a.estado !== 'INATIVO' && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              <Botao texto="Editar" tipo="secundario" onPress={() => ir({ nome: 'formAtracao', equipamento, atracao: a })} />
              <Botao texto="Remover" tipo="perigo" onPress={() => setRemover(a)} />
            </View>
          )}
        </Cartao>
      ))}
      <Confirmacao
        visivel={remover !== null}
        titulo="Remover atração"
        mensagem={`“${remover?.titulo}” sai da exibição pública. O histórico fica guardado na auditoria.`}
        textoConfirmar="Remover"
        onConfirmar={confirmarRemocao}
        onCancelar={() => setRemover(null)}
      />
    </Tela>
  );
}
