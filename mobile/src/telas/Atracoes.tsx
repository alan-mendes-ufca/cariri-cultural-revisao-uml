// Atrações do equipamento (visão do administrador) e remoção (UC-041).
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api, Atracao, PerfilLocal } from '../api';
import {
  Botao,
  Carregando,
  Cartao,
  Confirmacao,
  EstadoVazio,
  Icone,
  MensagemErro,
  SeloEstado,
  Tela,
} from '../componentes';
import { useApp } from '../navegacao';
import { espaco, raio, tipo, useTema } from '../tema';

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
    <Tela
      modo="interna"
      tituloCabecalho="Atrações"
      subtituloCabecalho={equipamento.nome}
      acaoDireita={
        equipamento.estado === 'PUBLICADO' ? (
          <Botao
            texto="Público"
            icone="visibility"
            tipo="contorno"
            compacto
            onPress={() => ir({ nome: 'perfil', localId: equipamento.id })}
          />
        ) : undefined
      }
    >
      {/* Resumo e botão principal */}
      <Cartao
        estilo={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: espaco.sm,
        }}
      >
        <View style={{ gap: 4 }}>
          <SeloEstado estado={equipamento.estado} />
          <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
            {atracoes
              ? `${atracoes.length} ${atracoes.length === 1 ? 'atração cadastrada' : 'atrações cadastradas'}`
              : 'Carregando atrações...'}
          </Text>
        </View>
        <Botao
          texto="Nova atração"
          icone="add"
          tipo="pilula"
          compacto
          onPress={() => ir({ nome: 'formAtracao', equipamento })}
        />
      </Cartao>

      <MensagemErro erro={erro} />
      {!atracoes && !erro ? <Carregando /> : null}

      {atracoes?.length === 0 ? (
        <EstadoVazio
          icone="attractions"
          titulo="Nenhuma atração cadastrada"
          descricao="Cadastre exposições, espaços ou experiências disponíveis neste equipamento cultural."
          acaoTexto="Cadastrar primeira atração"
          onAcao={() => ir({ nome: 'formAtracao', equipamento })}
        />
      ) : null}

      {atracoes?.map((a) => (
        <Cartao key={a.id} estilo={{ padding: 0, overflow: 'hidden', gap: 0 }}>
          <View style={{ padding: espaco.margem, gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: espaco.base }}>
              <Text style={[tipo.titleMd, { color: cores.onSurface, flex: 1 }]}>{a.titulo}</Text>
              <SeloEstado estado={a.estado} />
            </View>
            <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>{a.descricao}</Text>
            {a.horarios_visitacao ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icone nome="schedule" tamanho={15} cor={cores.primary} />
                <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{a.horarios_visitacao}</Text>
              </View>
            ) : null}
            {a.estado === 'PENDENTE' && a.pendencias?.length ? (
              <View
                style={{
                  flexDirection: 'row',
                  gap: 6,
                  padding: 10,
                  borderRadius: raio.lg,
                  backgroundColor: cores.avisoContainer,
                }}
              >
                <Icone nome="info-outline" tamanho={15} cor={cores.aviso} />
                <Text style={[tipo.caption, { color: cores.aviso, flex: 1 }]}>
                  Falta para publicar: {a.pendencias.join(', ')}.
                </Text>
              </View>
            ) : null}
          </View>

          {a.estado !== 'INATIVO' ? (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'flex-end',
                gap: espaco.base,
                paddingHorizontal: espaco.margem,
                paddingVertical: 10,
                borderTopWidth: 1,
                borderTopColor: cores.outlineVariant,
                backgroundColor: cores.surfaceContainerLow,
              }}
            >
              <Botao
                texto="Remover"
                icone="delete-outline"
                tipo="texto"
                compacto
                onPress={() => setRemover(a)}
              />
              <Botao
                texto="Editar"
                icone="edit"
                tipo="contorno"
                compacto
                onPress={() => ir({ nome: 'formAtracao', equipamento, atracao: a })}
              />
            </View>
          ) : null}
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
