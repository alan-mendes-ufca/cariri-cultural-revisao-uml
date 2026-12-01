// UC-006 / SEQ08: Detalhes do local em experiência imersiva sem barra inferior.
// Galeria paginada com controles flutuantes (Voltar + Salvar), folha arredondada,
// status de funcionamento, grade de informações, horários, atrações e ofertas.
import { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { api, PerfilLocal } from '../api';
import {
  Aviso,
  Botao,
  BotaoIcone,
  Carregando,
  Cartao,
  CartaoInfo,
  Etiqueta,
  Icone,
  MensagemErro,
  NomeIcone,
  Tela,
  TOPO_SEGURO,
} from '../componentes';
import { useApp } from '../navegacao';
import { espaco, fonte, raio, tipo, useTema } from '../tema';
import { dataBr, hojeIso, iconeCategoria, periodoEvento } from '../visual';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const reais = (v?: number | null) =>
  v === null || v === undefined ? null : v === 0 ? 'Gratuito' : `R$ ${v.toFixed(2).replace('.', ',')}`;

function LinhaDetalhe({ icone, rotulo, texto }: { icone: NomeIcone; rotulo: string; texto?: string | null }) {
  const { cores } = useTema();
  if (!texto) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingTop: 6 }}>
      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: 10,
          backgroundColor: cores.surfaceContainerLow,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icone nome={icone} tamanho={16} cor={cores.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[tipo.captionSm, { color: cores.onSurfaceVariant, fontFamily: fonte.negrito }]}>
          {rotulo.toUpperCase()}
        </Text>
        <Text style={[tipo.bodyMd, { color: cores.onSurface }]}>{texto}</Text>
      </View>
    </View>
  );
}

export default function Perfil({ localId }: { localId: number }) {
  const { voltar, ir, sessao, estaSalvo, alternarSalvo } = useApp();
  const { cores } = useTema();
  const { width } = useWindowDimensions();
  const [local, setLocal] = useState<PerfilLocal | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [fotoAtiva, setFotoAtiva] = useState(0);
  const galeriaRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    setLocal(null);
    setErro(null);
    setFotoAtiva(0);
    api.perfil(localId).then(setLocal).catch(setErro);
  }, [localId]);

  if (erro) {
    return (
      <Tela modo="interna" tituloCabecalho="Perfil indisponível">
        <MensagemErro erro={erro} />
        <Botao texto="Voltar" icone="arrow-back" tipo="contorno" onPress={voltar} />
      </Tela>
    );
  }

  if (!local) {
    return (
      <Tela modo="interna" tituloCabecalho="Carregando local...">
        <Carregando />
      </Tela>
    );
  }

  const salvo = estaSalvo(local.id);
  const diaHoje = new Date().getDay();
  const hoje = hojeIso();
  const especialHoje = local.horarios.find((h) => h.excepcional && h.data === hoje);
  const regularHoje = local.horarios.find((h) => !h.excepcional && h.dia_semana === diaHoje);
  const temRegular = local.horarios.some((h) => !h.excepcional);

  const horarioResumo =
    local.tipo_local === 'Evento' && local.inicio
      ? new Date(local.inicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
      : especialHoje
        ? especialHoje.abertura === especialHoje.fechamento
          ? 'Hoje: fechado'
          : `Hoje: ${especialHoje.abertura} – ${especialHoje.fechamento}`
        : regularHoje
          ? `Hoje: ${regularHoje.abertura} – ${regularHoje.fechamento}`
          : temRegular
            ? 'Hoje: fechado'
            : null;

  const preco =
    local.tipo_local === 'EstabelecimentoGastronomico'
      ? local.faixa_precos || null
      : reais(local.valor_entrada);

  const larguraGaleria = Math.min(width, 760);
  const alturaGaleria = width > 640 ? 340 : 290;

  const aoRolarGaleria = (ev: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(ev.nativeEvent.contentOffset.x / larguraGaleria);
    if (idx !== fotoAtiva && idx >= 0 && idx < local.imagens.length) {
      setFotoAtiva(idx);
    }
  };

  const irParaFoto = (idx: number) => {
    const alvo = Math.max(0, Math.min(idx, local.imagens.length - 1));
    setFotoAtiva(alvo);
    galeriaRef.current?.scrollTo({ x: alvo * larguraGaleria, animated: true });
  };

  const horariosPorDia = DIAS.map((nomeDia, diaIdx) => {
    const faixas = local.horarios.filter((h) => !h.excepcional && h.dia_semana === diaIdx);
    return { diaIdx, nomeDia, faixas };
  }).filter((d) => d.faixas.length > 0);

  const capa = (
    <View style={{ backgroundColor: cores.surfaceContainerHigh }}>
      <View style={{ width: larguraGaleria, alignSelf: 'center', position: 'relative' }}>
        {local.imagens.length > 0 ? (
          <ScrollView
            ref={galeriaRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={aoRolarGaleria}
            onScroll={aoRolarGaleria}
            scrollEventThrottle={32}
          >
            {local.imagens.map((img) => (
              <View key={img.id} style={{ width: larguraGaleria, height: alturaGaleria }}>
                <Image
                  source={{ uri: img.url }}
                  style={{ width: larguraGaleria, height: alturaGaleria, backgroundColor: cores.surfaceContainerHigh }}
                  resizeMode="cover"
                  accessibilityLabel={img.foto_real ? `Foto de ${local.nome}` : 'Imagem ilustrativa de prato típico'}
                />
                {!img.foto_real ? (
                  <View style={{ position: 'absolute', bottom: 44, left: 16 }}>
                    <Etiqueta texto="Imagem ilustrativa" cor="#FFFFFF" fundo="rgba(18, 12, 10, 0.68)" />
                  </View>
                ) : null}
                {img.legenda ? (
                  <Text
                    style={[
                      tipo.captionSm,
                      {
                        position: 'absolute',
                        right: 14,
                        bottom: 44,
                        left: img.foto_real ? 14 : 168,
                        color: 'rgba(255,255,255,0.9)',
                        fontSize: 10,
                        textAlign: 'right',
                        textShadowColor: 'rgba(0,0,0,0.85)',
                        textShadowRadius: 4,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {img.legenda.replace('Imagem ilustrativa. ', '')}
                  </Text>
                ) : null}
              </View>
            ))}
          </ScrollView>
        ) : (
          <View
            style={{
              width: larguraGaleria,
              height: 220,
              backgroundColor: cores.surfaceContainerHigh,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icone nome={iconeCategoria(local.categorias)} tamanho={42} cor={cores.outline} />
          </View>
        )}

        {/* Controles flutuantes no topo da imagem */}
        <View
          style={{
            position: 'absolute',
            top: TOPO_SEGURO,
            left: 16,
            right: 16,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <BotaoIcone icone="arrow-back" label="Voltar" variante="flutuante" onPress={voltar} />

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {local.imagens.length > 1 ? (
              <View
                style={{
                  backgroundColor: 'rgba(20, 16, 15, 0.6)',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: raio.pilula,
                }}
              >
                <Text style={[tipo.captionSm, { color: '#FFFFFF' }]}>
                  {fotoAtiva + 1} / {local.imagens.length}
                </Text>
              </View>
            ) : null}

            {!sessao ? (
              <BotaoIcone
                icone={salvo ? 'bookmark' : 'bookmark-border'}
                label={salvo ? 'Remover dos salvos' : 'Salvar local'}
                variante="flutuante"
                corIcone={salvo ? '#FFD6D6' : '#FFFFFF'}
                onPress={() => alternarSalvo(local)}
              />
            ) : null}
          </View>
        </View>

        {/* Indicadores de página da galeria (clicáveis no web e touch) */}
        {local.imagens.length > 1 ? (
          <>
            {fotoAtiva > 0 ? (
              <View style={{ position: 'absolute', left: 12, top: alturaGaleria / 2 - 20 }}>
                <BotaoIcone
                  icone="chevron-left"
                  label="Foto anterior"
                  variante="flutuante"
                  onPress={() => irParaFoto(fotoAtiva - 1)}
                />
              </View>
            ) : null}
            {fotoAtiva < local.imagens.length - 1 ? (
              <View style={{ position: 'absolute', right: 12, top: alturaGaleria / 2 - 20 }}>
                <BotaoIcone
                  icone="chevron-right"
                  label="Próxima foto"
                  variante="flutuante"
                  onPress={() => irParaFoto(fotoAtiva + 1)}
                />
              </View>
            ) : null}
            <View
              style={{
                position: 'absolute',
                bottom: 34,
                left: 0,
                right: 0,
                flexDirection: 'row',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              {local.imagens.map((img, i) => (
                <Pressable
                  key={img.id}
                  onPress={() => irParaFoto(i)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver foto ${i + 1}`}
                  hitSlop={8}
                  style={{
                    width: i === fotoAtiva ? 18 : 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: i === fotoAtiva ? '#FFFFFF' : 'rgba(255,255,255,0.48)',
                  }}
                />
              ))}
            </View>
          </>
        ) : null}
      </View>

      {/* Folha arredondada de transição para o conteúdo */}
      <View
        style={{
          marginTop: -24,
          height: 24,
          borderTopLeftRadius: raio.folha,
          borderTopRightRadius: raio.folha,
          backgroundColor: cores.background,
          maxWidth: 760,
          width: '100%',
          alignSelf: 'center',
        }}
      />
    </View>
  );

  return (
    <Tela modo="imersiva" topo={capa}>
      {/* Identificação principal e status */}
      <View style={{ gap: espaco.sm, marginTop: -8 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {local.categorias.map((nome) => (
            <Etiqueta
              key={nome}
              texto={nome}
              cor={cores.onSecondaryFixed}
              fundo={cores.secondaryFixed}
            />
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icone nome="location-on" tamanho={15} cor={cores.primary} />
            <Text style={[tipo.caption, { color: cores.onSurfaceVariant, fontFamily: fonte.semi }]}>
              {local.cidade}, CE
            </Text>
          </View>
        </View>

        <Text style={[tipo.headlineLg, { color: cores.onSurface }]} accessibilityRole="header">
          {local.nome}
        </Text>

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: espaco.sm,
            paddingTop: 2,
          }}
        >
          <Etiqueta
            texto={local.aberto_agora ? 'Aberto agora' : 'Fechado agora'}
            cor={local.aberto_agora ? cores.sucesso : cores.onSurfaceVariant}
            fundo={local.aberto_agora ? cores.sucessoContainer : cores.surfaceContainerHigh}
            ponto={local.aberto_agora ? cores.sucesso : cores.outline}
          />
          {horarioResumo ? (
            <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{horarioResumo}</Text>
          ) : null}
        </View>
      </View>

      {especialHoje && local.tipo_local !== 'Evento' ? (
        <Aviso icone="event" texto={`Horário especial hoje: ${especialHoje.abertura} às ${especialHoje.fechamento}.`} />
      ) : null}
      {local.alerta_procedencia ? <Aviso icone="warning-amber" texto={local.alerta_procedencia} /> : null}

      {/* Grade de informações rápidas */}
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

      {/* Sobre e detalhes estruturados */}
      <View style={{ gap: espaco.sm }}>
        <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>Sobre o local</Text>
        <Cartao estilo={{ gap: espaco.sm }}>
          <Text style={[tipo.bodyLg, { color: cores.onSurface }]}>{local.descricao}</Text>
          <LinhaDetalhe icone="place" rotulo="Endereço" texto={local.endereco} />
          <LinhaDetalhe icone="restaurant-menu" rotulo="Cardápio" texto={local.cardapio} />
          <LinhaDetalhe icone="music-note" rotulo="Programação" texto={local.programacao_musical} />
          <LinhaDetalhe icone="room-service" rotulo="Serviços" texto={local.servicos_disponiveis} />
          <LinhaDetalhe icone="rule" rotulo="Regras de visitação" texto={local.regras_do_local} />
        </Cartao>
      </View>

      {/* Horários da semana */}
      {local.tipo_local !== 'Evento' && horariosPorDia.length > 0 ? (
        <View style={{ gap: espaco.sm }}>
          <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>Horários de funcionamento</Text>
          <Cartao estilo={{ padding: 0, overflow: 'hidden', gap: 0 }}>
            {horariosPorDia.map((item, idx) => {
              const ehHoje = item.diaIdx === diaHoje;
              return (
                <View
                  key={item.diaIdx}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingHorizontal: espaco.margem,
                    paddingVertical: 12,
                    backgroundColor: ehHoje ? cores.secondaryFixed : 'transparent',
                    borderBottomWidth: idx === horariosPorDia.length - 1 ? 0 : 1,
                    borderBottomColor: cores.outlineVariant,
                  }}
                >
                  <Text
                    style={[
                      tipo.labelMd,
                      {
                        color: ehHoje ? cores.primary : cores.onSurface,
                        fontFamily: ehHoje ? fonte.negrito : fonte.medio,
                      },
                    ]}
                  >
                    {item.nomeDia}
                    {ehHoje ? ' (hoje)' : ''}
                  </Text>
                  <Text
                    style={[
                      tipo.bodyMd,
                      {
                        color: ehHoje ? cores.onSecondaryFixed : cores.onSurfaceVariant,
                        fontFamily: ehHoje ? fonte.semi : fonte.regular,
                      },
                    ]}
                  >
                    {item.faixas.map((f) => `${f.abertura} – ${f.fechamento}`).join(' · ')}
                  </Text>
                </View>
              );
            })}
          </Cartao>
        </View>
      ) : null}

      {/* Atrações */}
      {local.atracoes && local.atracoes.length > 0 ? (
        <View style={{ gap: espaco.sm }}>
          <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>Atrações</Text>
          {local.atracoes.map((a) => (
            <Cartao key={a.id} estilo={{ gap: 6 }}>
              <Text style={[tipo.titleMd, { color: cores.onSurface }]}>{a.titulo}</Text>
              <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>{a.descricao}</Text>
              {a.horarios_visitacao ? (
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 4 }}>
                  <Icone nome="schedule" tamanho={15} cor={cores.primary} />
                  <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{a.horarios_visitacao}</Text>
                </View>
              ) : null}
            </Cartao>
          ))}
        </View>
      ) : null}

      {/* Sede do evento (associação sedia) */}
      {local.tipo_local === 'Evento' && local.sede ? (
        <Cartao
          onPress={local.sede.publicado ? () => ir({ nome: 'perfil', localId: local.sede!.id }) : undefined}
          estilo={{ flexDirection: 'row', alignItems: 'center', gap: espaco.sm }}
        >
          <Icone nome="storefront" tamanho={22} cor={cores.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>Sediado em</Text>
            <Text style={[tipo.titleMd, { color: cores.onSurface }]}>{local.sede.nome}</Text>
          </View>
          {local.sede.publicado ? <Icone nome="chevron-right" tamanho={22} cor={cores.outline} /> : null}
        </Cartao>
      ) : null}

      {/* UC-009: agenda de eventos sediados aqui */}
      {local.tipo_local !== 'Evento' ? (
        <View style={{ gap: espaco.sm }}>
          <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>Agenda</Text>
          {local.eventos && local.eventos.length > 0 ? (
            local.eventos.map((ev) => (
              <Cartao
                key={ev.id}
                onPress={() => ir({ nome: 'perfil', localId: ev.id })}
                estilo={{ borderLeftWidth: 4, borderLeftColor: cores.primary, gap: 6 }}
              >
                <Text style={[tipo.titleMd, { color: cores.onSurface }]}>{ev.nome}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Icone nome="event" tamanho={15} cor={cores.primary} />
                  <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{periodoEvento(ev.inicio, ev.fim)}</Text>
                </View>
              </Cartao>
            ))
          ) : (
            // UC-009 A1: sem programação vigente.
            <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>Não há eventos programados neste local.</Text>
          )}
        </View>
      ) : null}

      {/* Ofertas */}
      {local.ofertas && local.ofertas.length > 0 ? (
        <View style={{ gap: espaco.sm }}>
          <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>Ofertas vigentes</Text>
          {local.ofertas.map((o) => (
            <Cartao key={o.id} estilo={{ borderLeftWidth: 4, borderLeftColor: cores.primary, gap: 6 }}>
              <Text style={[tipo.titleMd, { color: cores.onSurface }]}>{o.titulo}</Text>
              <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>{o.descricao}</Text>
              <View style={{ marginTop: 4 }}>
                <Etiqueta
                  texto={`Válida até ${dataBr(o.fim_validade)}`}
                  cor={cores.onSecondaryFixed}
                  fundo={cores.secondaryFixed}
                />
              </View>
            </Cartao>
          ))}
        </View>
      ) : null}

      {/* Rodapé de procedência */}
      <View
        style={{
          paddingTop: espaco.base,
          borderTopWidth: 1,
          borderTopColor: cores.outlineVariant,
          gap: 4,
        }}
      >
        <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
          Fonte dos dados: {local.fonte_dados || 'não informada'}
          {local.data_ultima_verificacao ? ` · verificado em ${dataBr(local.data_ultima_verificacao)}` : ''}
        </Text>
      </View>
    </Tela>
  );
}
