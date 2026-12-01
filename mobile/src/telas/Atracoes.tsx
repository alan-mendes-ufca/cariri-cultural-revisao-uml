// Atrações do equipamento (visão do administrador) e remoção (UC-041), no
// layout de "Gerenciar Local" do protótipo de IHC.
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api, Atracao, PerfilLocal } from '../api';
import { Botao, Carregando, Cartao, Confirmacao, MensagemErro, SeloEstado, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, tipo, useTema } from '../tema';

export default function Atracoes({ equipamento }: { equipamento: PerfilLocal }) {
  const { sessao, ir, rota } = useApp();
  const { cores } = useTema();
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
    <Tela eyebrow="DASHBOARD DE GESTÃO" titulo={equipamento.nome} subtitulo="Gerencie as atrações do seu espaço cultural.">
      <View style={{ flexDirection: 'row', gap: espaco.base, flexWrap: 'wrap' }}>
        {equipamento.estado === 'PUBLICADO' && (
          <Botao texto="Ver público" icone="visibility" tipo="contorno" onPress={() => ir({ nome: 'perfil', localId: equipamento.id })} />
        )}
        <Botao texto="Nova atração" icone="add" tipo="pilula" onPress={() => ir({ nome: 'formAtracao', equipamento })} />
      </View>
      <MensagemErro erro={erro} />
      {!atracoes && !erro && <Carregando />}
      {atracoes?.length === 0 && <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>Nenhuma atração cadastrada.</Text>}
      {atracoes?.map((a) => (
        <Cartao key={a.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espaco.base }}>
            <Text style={[tipo.labelMd, { color: cores.onSurface, fontSize: 16, flex: 1 }]}>{a.titulo}</Text>
            <SeloEstado estado={a.estado} />
          </View>
          <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>{a.descricao}</Text>
          {a.estado === 'PENDENTE' && a.pendencias?.length ? (
            <Text style={[tipo.caption, { color: cores.aviso }]}>Falta para publicar: {a.pendencias.join(', ')}.</Text>
          ) : null}
          {a.estado !== 'INATIVO' && (
            <View style={{ flexDirection: 'row', gap: espaco.base, marginTop: 4 }}>
              <Botao texto="Editar" icone="edit" tipo="contorno" onPress={() => ir({ nome: 'formAtracao', equipamento, atracao: a })} />
              <Botao texto="Remover" icone="delete-outline" tipo="texto" onPress={() => setRemover(a)} />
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
