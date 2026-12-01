// Ofertas do estabelecimento em todos os estados do ST02 e remoção (UC-046).
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api, Oferta, PerfilLocal } from '../api';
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
import { dataBr } from '../visual';

export default function Ofertas({ estabelecimento }: { estabelecimento: PerfilLocal }) {
  const { sessao, ir, rota } = useApp();
  const { cores } = useTema();
  const [ofertas, setOfertas] = useState<Oferta[] | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [remover, setRemover] = useState<Oferta | null>(null);

  const carregar = useCallback(async () => {
    try {
      setOfertas(await api.ofertas(sessao!.token, estabelecimento.id));
    } catch (e) {
      setErro(e);
    }
  }, [sessao, estabelecimento.id]);

  useEffect(() => {
    if (rota.nome === 'ofertas') carregar();
  }, [carregar, rota]);

  async function confirmarRemocao() {
    if (!remover) return;
    setErro(null);
    try {
      await api.removerOferta(sessao!.token, remover.id);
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
      tituloCabecalho="Ofertas"
      subtituloCabecalho={estabelecimento.nome}
      acaoDireita={
        estabelecimento.estado === 'PUBLICADO' ? (
          <Botao
            texto="Público"
            icone="visibility"
            tipo="contorno"
            compacto
            onPress={() => ir({ nome: 'perfil', localId: estabelecimento.id })}
          />
        ) : undefined
      }
    >
      {estabelecimento.estado === 'INATIVO' ? (
        <Aviso
          icone="block"
          texto="Este estabelecimento está inativo: novas ofertas ficam pendentes (RN-071, RN-072)."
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
        <View style={{ gap: 4 }}>
          <SeloEstado estado={estabelecimento.estado} />
          <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
            {ofertas
              ? `${ofertas.length} ${ofertas.length === 1 ? 'oferta registrada' : 'ofertas registradas'}`
              : 'Carregando ofertas...'}
          </Text>
        </View>
        <Botao
          texto="Nova oferta"
          icone="add"
          tipo="pilula"
          compacto
          onPress={() => ir({ nome: 'formOferta', estabelecimento })}
        />
      </Cartao>

      <MensagemErro erro={erro} />
      {!ofertas && !erro ? <Carregando /> : null}

      {ofertas?.length === 0 ? (
        <EstadoVazio
          icone="sell"
          titulo="Nenhuma oferta cadastrada"
          descricao="Divulgue promoções, cardápios especiais ou eventos temporários deste estabelecimento."
          acaoTexto="Criar primeira oferta"
          onAcao={() => ir({ nome: 'formOferta', estabelecimento })}
        />
      ) : null}

      {ofertas?.map((o) => (
        <Cartao key={o.id} estilo={{ padding: 0, overflow: 'hidden', gap: 0 }}>
          <View style={{ padding: espaco.margem, gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: espaco.base }}>
              <Text style={[tipo.titleMd, { color: cores.onSurface, flex: 1 }]}>{o.titulo}</Text>
              <SeloEstado estado={o.estado} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icone nome="event" tamanho={15} cor={cores.primary} />
              <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
                {dataBr(o.inicio_validade)} a {dataBr(o.fim_validade)}
                {o.estado === 'PUBLICADO' && !o.vigente ? ' · ainda não começou' : ''}
              </Text>
            </View>
            {o.estado === 'PENDENTE' && o.pendencias?.length ? (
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
                  Falta para publicar: {o.pendencias.join(', ')}.
                </Text>
              </View>
            ) : null}
            {o.estado === 'ARQUIVADO' ? (
              <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
                Validade encerrada (RN-073).
              </Text>
            ) : null}
          </View>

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
            {o.estado !== 'INATIVO' && o.estado !== 'ARQUIVADO' ? (
              <Botao
                texto="Remover"
                icone="delete-outline"
                tipo="texto"
                compacto
                onPress={() => setRemover(o)}
              />
            ) : null}
            {/* Edição de ARQUIVADO/INATIVO mantida para demonstrar bloqueio de transição inválida do ST02 */}
            <Botao
              texto={o.estado === 'ARQUIVADO' || o.estado === 'INATIVO' ? 'Editar (ST02)' : 'Editar'}
              icone="edit"
              tipo="contorno"
              compacto
              onPress={() => ir({ nome: 'formOferta', estabelecimento, oferta: o })}
            />
          </View>
        </Cartao>
      ))}

      <Confirmacao
        visivel={remover !== null}
        titulo="Remover oferta"
        mensagem={`“${remover?.titulo}” sai da exibição pública. O conteúdo anterior fica guardado (RN-075).`}
        textoConfirmar="Remover"
        onConfirmar={confirmarRemocao}
        onCancelar={() => setRemover(null)}
      />
    </Tela>
  );
}
