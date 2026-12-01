// UC-006 / SEQ08 no layout de "Detalhes do Local" do protótipo de IHC:
// foto de capa, folha arredondada com título, status "ABERTO AGORA",
// grade de informações (horário, preços, acessibilidade, segurança) e "Sobre".
import { useEffect, useState } from 'react';
import { Image, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { api, PerfilLocal } from '../api';
import { Aviso, Botao, Carregando, Cartao, CartaoInfo, Etiqueta, Icone, MensagemErro, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, fonte, raio, tipo, useTema } from '../tema';
import { dataBr, hojeIso, iconeCategoria } from '../visual';

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const reais = (v?: number | null) => (v === null || v === undefined ? null : v === 0 ? 'Gratuito' : `R$ ${v.toFixed(2).replace('.', ',')}`);

export default function Perfil({ localId }: { localId: number }) {
  const { voltar } = useApp();
  const { cores } = useTema();
  const { width } = useWindowDimensions();
  const [local, setLocal] = useState<PerfilLocal | null>(null);
  const [erro, setErro] = useState<unknown>(null);

  useEffect(() => {
    api.perfil(localId).then(setLocal).catch(setErro);
  }, [localId]);

  if (erro) {
    return (
      <Tela titulo="Perfil indisponível">
        <MensagemErro erro={erro} />
        <Botao texto="Voltar" icone="arrow-back" tipo="contorno" onPress={voltar} />
      </Tela>
    );
  }
  if (!local) {
    return (
      <Tela>
        <Carregando />
      </Tela>
    );
  }

  const hoje = hojeIso();
  const especialHoje = local.horarios.find((h) => h.excepcional && h.data === hoje);
  // Horário de HOJE: o excepcional do dia (A1) ou o regular do dia da semana.
  const regularHoje = local.horarios.find((h) => !h.excepcional && h.dia_semana === new Date().getDay());
  const temRegular = local.horarios.some((h) => !h.excepcional);
  const horarioResumo =
    local.tipo_local === 'Evento' && local.inicio
      ? new Date(local.inicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
      : especialHoje
        ? especialHoje.abertura === especialHoje.fechamento
          ? 'Hoje: fechado'
          : `Hoje: ${especialHoje.abertura} - ${especialHoje.fechamento}`
        : regularHoje
          ? `Hoje: ${regularHoje.abertura} - ${regularHoje.fechamento}`
          : temRegular
            ? 'Hoje: fechado'
            : null;
  // Equipamento: valor de entrada. Estabelecimento: faixa de preços.
  const preco = local.tipo_local === 'EstabelecimentoGastronomico' ? local.faixa_precos || null : reais(local.valor_entrada);

  const capa = (
    <View>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
        {local.imagens.map((img) => (
          // E3: se uma imagem falhar, as demais e o texto continuam visíveis.
          <View key={img.id} style={{ width, height: 280 }}>
            <Image
              source={{ uri: img.url }}
              style={{ width, height: 280, backgroundColor: cores.surfaceContainerHigh }}
              accessibilityLabel={img.foto_real ? `Foto de ${local.nome}` : 'Imagem ilustrativa de prato típico'}
            />
            {!img.foto_real && (
              <View style={{ position: 'absolute', top: 12, left: 12 }}>
                <Etiqueta texto="Imagem ilustrativa" cor="#FFFFFF" fundo="rgba(0,0,0,0.55)" />
              </View>
            )}
            {img.legenda ? (
              <Text
                style={[tipo.caption, { position: 'absolute', right: 8, bottom: 34, left: 8, color: '#FFFFFF', fontSize: 10, textAlign: 'right', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 4 }]}
                numberOfLines={1}
              >
                {img.legenda.replace('Imagem ilustrativa. ', '')}
              </Text>
            ) : null}
          </View>
        ))}
      </ScrollView>
      {local.imagens.length > 0 && (
      <View
        style={{
          marginTop: -28,
          height: 28,
          borderTopLeftRadius: raio.folha,
          borderTopRightRadius: raio.folha,
          backgroundColor: cores.background,
        }}
      />
      )}
    </View>
  );

  return (
    <Tela topo={capa}>
      <View style={{ gap: espaco.base }}>
        <Text style={[tipo.headlineLg, { color: cores.onSurface }]} accessibilityRole="header">
          {local.nome}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: espaco.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icone nome={iconeCategoria(local.categoria)} tamanho={16} cor={cores.primary} />
            <Text style={[tipo.labelMd, { color: cores.onSurfaceVariant }]}>{local.categoria}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: local.aberto_agora ? cores.sucesso : cores.outline }} />
            <Text style={[tipo.labelMd, { color: local.aberto_agora ? cores.sucesso : cores.onSurfaceVariant, fontFamily: fonte.negrito }]}>
              {local.aberto_agora ? 'ABERTO AGORA' : 'FECHADO AGORA'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icone nome="location-on" tamanho={16} cor={cores.primary} />
            <Text style={[tipo.labelMd, { color: cores.onSurfaceVariant }]}>{local.cidade}, CE</Text>
          </View>
        </View>
      </View>

      {especialHoje && local.tipo_local !== 'Evento' ? (
        <Aviso icone="event" texto={`Horário especial hoje: ${especialHoje.abertura} às ${especialHoje.fechamento}.`} />
      ) : null}
      {local.alerta_procedencia ? <Aviso icone="warning-amber" texto={local.alerta_procedencia} /> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm }}>
        <CartaoInfo icone="schedule" rotulo={local.tipo_local === 'Evento' ? 'Quando' : 'Horário'} valor={horarioResumo} />
        <CartaoInfo icone="payments" rotulo="Preços" valor={preco} />
        <CartaoInfo icone="music-note" rotulo="Couvert artístico" valor={reais(local.couvert_artistico)} />
        <CartaoInfo icone="category" rotulo="Tipo" valor={local.tipo} />
        <CartaoInfo icone="accessible" rotulo="Acessibilidade" valor={local.acessibilidade} />
        <CartaoInfo icone="verified-user" rotulo="Segurança" valor={local.informacoes_seguranca} />
        <CartaoInfo icone="child-care" rotulo="Para crianças" valor={local.adequacao_infantil} />
        <CartaoInfo icone="call" rotulo="Contato" valor={local.contato} />
      </View>

      <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>Sobre</Text>
      <Cartao>
        <Text style={[tipo.bodyLg, { color: cores.onSurface }]}>{local.descricao}</Text>
        {local.endereco ? (
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: espaco.base }}>
            <Icone nome="place" tamanho={18} cor={cores.primary} />
            <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant, flex: 1 }]}>{local.endereco}</Text>
          </View>
        ) : null}
        {local.regras_do_local ? <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>Regras: {local.regras_do_local}</Text> : null}
        {local.servicos_disponiveis ? <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>Serviços: {local.servicos_disponiveis}</Text> : null}
        {local.cardapio ? <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>Cardápio: {local.cardapio}</Text> : null}
        {local.programacao_musical ? (
          <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>Programação: {local.programacao_musical}</Text>
        ) : null}
      </Cartao>

      {local.tipo_local !== 'Evento' && local.horarios.some((h) => !h.excepcional) && (
        <Cartao>
          <Text style={[tipo.labelMd, { color: cores.onSurface }]}>Horários de funcionamento</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.base }}>
            {local.horarios
              .filter((h) => !h.excepcional)
              .map((h, i) => (
                <Etiqueta key={i} texto={`${DIAS[h.dia_semana ?? 0]} ${h.abertura}-${h.fechamento}`} />
              ))}
          </View>
        </Cartao>
      )}

      {local.atracoes && local.atracoes.length > 0 && (
        <View style={{ gap: espaco.sm }}>
          <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>Atrações</Text>
          {local.atracoes.map((a) => (
            <Cartao key={a.id}>
              <Text style={[tipo.labelMd, { color: cores.primary, fontSize: 16 }]}>{a.titulo}</Text>
              <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>{a.descricao}</Text>
              {a.horarios_visitacao ? (
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Icone nome="schedule" tamanho={16} cor={cores.onSurfaceVariant} />
                  <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{a.horarios_visitacao}</Text>
                </View>
              ) : null}
            </Cartao>
          ))}
        </View>
      )}

      {local.ofertas && local.ofertas.length > 0 && (
        <View style={{ gap: espaco.sm }}>
          <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>Ofertas</Text>
          {local.ofertas.map((o) => (
            <Cartao key={o.id} estilo={{ borderLeftWidth: 4, borderLeftColor: cores.primary }}>
              <Text style={[tipo.labelMd, { color: cores.primary, fontSize: 16 }]}>{o.titulo}</Text>
              <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>{o.descricao}</Text>
              <Etiqueta texto={`Válida até ${dataBr(o.fim_validade)}`} />
            </Cartao>
          ))}
        </View>
      )}

      <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
        Fonte: {local.fonte_dados || 'não informada'}
        {local.data_ultima_verificacao ? ` · verificado em ${dataBr(local.data_ultima_verificacao)}` : ''}
      </Text>
    </Tela>
  );
}
