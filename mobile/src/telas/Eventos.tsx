// Eventos de uma sede (ou todos, para a plataforma) em todos os estados do ST04,
// com cancelamento e reativação (UC-090).
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api, PerfilLocal } from '../api';
import {
  Aviso,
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
import { periodoEvento } from '../visual';

type Acao = 'desativar' | 'reativar' | 'publicar';

export default function Eventos({ sede }: { sede?: PerfilLocal }) {
  const { sessao, ir, rota } = useApp();
  const { cores } = useTema();
  const [eventos, setEventos] = useState<PerfilLocal[] | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [pedido, setPedido] = useState<{ evento: PerfilLocal; acao: Acao } | null>(null);

  const carregar = useCallback(async () => {
    try {
      setEventos(await api.eventos(sessao!.token, sede?.id));
    } catch (e) {
      setErro(e);
    }
  }, [sessao, sede?.id]);

  useEffect(() => {
    if (rota.nome === 'eventos') carregar();
  }, [carregar, rota]);

  async function confirmar() {
    if (!pedido) return;
    setErro(null);
    try {
      await api.mudarEstadoLocal(sessao!.token, pedido.evento.id, pedido.acao);
      await carregar();
    } catch (e) {
      setErro(e);
    } finally {
      setPedido(null);
    }
  }

  const novo = () => ir({ nome: 'formEvento', sede });

  return (
    <Tela modo="interna" tituloCabecalho="Eventos" subtituloCabecalho={sede?.nome ?? 'Todos os eventos'}>
      {sede && sede.estado !== 'PUBLICADO' ? (
        <Aviso
          icone="block"
          texto="Este local não está publicado: os eventos dele ficam pendentes até ele voltar a ser publicado (UC-009 E1)."
        />
      ) : null}

      <Cartao
        estilo={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: espaco.sm,
        }}
      >
        <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
          {eventos
            ? `${eventos.length} ${eventos.length === 1 ? 'evento registrado' : 'eventos registrados'}`
            : 'Carregando eventos...'}
        </Text>
        <Botao texto="Novo evento" icone="add" tipo="pilula" compacto onPress={novo} />
      </Cartao>

      <MensagemErro erro={erro} />
      {!eventos && !erro ? <Carregando /> : null}

      {eventos?.length === 0 ? (
        <EstadoVazio
          icone="event"
          titulo="Nenhum evento cadastrado"
          descricao="Divulgue shows, feiras e outras programações com data marcada."
          acaoTexto="Criar primeiro evento"
          onAcao={novo}
        />
      ) : null}

      {eventos?.map((ev) => (
        <Cartao key={ev.id} estilo={{ padding: 0, overflow: 'hidden', gap: 0 }}>
          <View style={{ padding: espaco.margem, gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: espaco.base }}>
              <Text style={[tipo.titleMd, { color: cores.onSurface, flex: 1 }]}>{ev.nome}</Text>
              <SeloEstado estado={ev.estado} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icone nome="event" tamanho={15} cor={cores.primary} />
              <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{periodoEvento(ev.inicio, ev.fim)}</Text>
            </View>
            {!sede ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icone nome="location-on" tamanho={15} cor={cores.primary} />
                <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
                  {ev.sede ? ev.sede.nome : ev.endereco || 'Sem sede'}
                </Text>
              </View>
            ) : null}
            {ev.estado === 'PENDENTE' && ev.pendencias?.length ? (
              <View style={{ flexDirection: 'row', gap: 6, padding: 10, borderRadius: raio.lg, backgroundColor: cores.avisoContainer }}>
                <Icone nome="info-outline" tamanho={15} cor={cores.aviso} />
                <Text style={[tipo.caption, { color: cores.aviso, flex: 1 }]}>
                  Falta para publicar: {ev.pendencias.join(', ')}.
                </Text>
              </View>
            ) : null}
            {ev.estado === 'ARQUIVADO' ? (
              <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>Evento encerrado (RN-084).</Text>
            ) : null}
            {ev.estado === 'INATIVO' ? (
              <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>Evento cancelado.</Text>
            ) : null}
          </View>

          {ev.estado !== 'ARQUIVADO' ? (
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
              {ev.estado === 'PUBLICADO' ? (
                <Botao
                  texto="Ver público"
                  icone="visibility"
                  tipo="contorno"
                  compacto
                  onPress={() => ir({ nome: 'perfil', localId: ev.id })}
                />
              ) : null}
              {ev.estado === 'PENDENTE' ? (
                <Botao
                  texto="Publicar"
                  icone="publish"
                  tipo="secundario"
                  compacto
                  onPress={() => setPedido({ evento: ev, acao: 'publicar' })}
                />
              ) : null}
              {ev.estado === 'INATIVO' ? (
                <Botao
                  texto="Reativar"
                  icone="restart-alt"
                  tipo="secundario"
                  compacto
                  onPress={() => setPedido({ evento: ev, acao: 'reativar' })}
                />
              ) : (
                <Botao
                  texto="Cancelar evento"
                  icone="event-busy"
                  tipo="texto"
                  compacto
                  onPress={() => setPedido({ evento: ev, acao: 'desativar' })}
                />
              )}
            </View>
          ) : null}
        </Cartao>
      ))}

      <Confirmacao
        visivel={pedido !== null}
        titulo={
          pedido?.acao === 'desativar' ? 'Cancelar evento' : pedido?.acao === 'reativar' ? 'Reativar evento' : 'Publicar evento'
        }
        mensagem={
          pedido?.acao === 'desativar'
            ? `“${pedido.evento.nome}” sai da agenda pública. O histórico fica guardado na auditoria.`
            : pedido?.acao === 'reativar'
              ? `“${pedido.evento.nome}” volta como pendente. Depois, use "Publicar" para devolvê-lo à agenda.`
              : `“${pedido?.evento.nome}” entra na agenda se os dados mínimos estiverem completos e a sede publicada.`
        }
        textoConfirmar="Confirmar"
        varianteConfirmar={pedido?.acao === 'desativar' ? 'perigo' : 'primario'}
        onConfirmar={confirmar}
        onCancelar={() => setPedido(null)}
      />
    </Tela>
  );
}
