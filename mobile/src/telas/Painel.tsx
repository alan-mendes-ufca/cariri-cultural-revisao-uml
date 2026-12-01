// Workspace principal do gestor (RN-066, RN-067 e ciclo de estados ST03).
// KPIs clicáveis e filtros por status organizam os locais vinculados sem poluição visual.
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { api, Estado, PerfilLocal } from '../api';
import {
  Botao,
  Carregando,
  Cartao,
  Chip,
  Confirmacao,
  EstadoVazio,
  Etiqueta,
  Icone,
  MensagemErro,
  SeloEstado,
  Tela,
} from '../componentes';
import { useApp } from '../navegacao';
import { espaco, fonte, raio, tipo, useTema } from '../tema';
import { iconeCategoria } from '../visual';

const nomesPerfil = {
  AdministradorPlataforma: 'Administrador da plataforma',
  AdministradorEquipamento: 'Gestor de equipamento cultural',
  AdministradorEstabelecimento: 'Gestor gastronômico',
};

type AcaoEstado = 'publicar' | 'desativar' | 'reativar';
type FiltroEstado = 'TODOS' | 'PUBLICADO' | 'PENDENTE' | 'INATIVO';

export default function Painel() {
  const { sessao, ir, rota } = useApp();
  const { cores } = useTema();
  const [locais, setLocais] = useState<PerfilLocal[] | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [filtro, setFiltro] = useState<FiltroEstado>('TODOS');
  const [pedido, setPedido] = useState<{ local: PerfilLocal; acao: AcaoEstado } | null>(null);

  const carregar = useCallback(async () => {
    if (!sessao) return;
    try {
      setLocais((await api.painel(sessao.token)).locais);
    } catch (e) {
      setErro(e);
    }
  }, [sessao]);

  useEffect(() => {
    if (rota.nome === 'painel') carregar();
  }, [carregar, rota]);

  if (!sessao) return null;
  const perfil = sessao.administrador.perfil;
  const primeiroNome = sessao.administrador.nome.split(/\s+/)[0] || sessao.administrador.nome;

  const publicados = locais?.filter((l) => l.estado === 'PUBLICADO').length ?? 0;
  const pendentes = locais?.filter((l) => l.estado === 'PENDENTE').length ?? 0;
  const inativos = locais?.filter((l) => l.estado === 'INATIVO').length ?? 0;

  const locaisFiltrados = (locais ?? []).filter((l) => filtro === 'TODOS' || l.estado === filtro);

  async function mudarEstado() {
    if (!pedido) return;
    setErro(null);
    try {
      await api.mudarEstadoLocal(sessao!.token, pedido.local.id, pedido.acao);
      await carregar();
    } catch (e) {
      setErro(e);
    } finally {
      setPedido(null);
    }
  }

  const metricas: { id: FiltroEstado; rotulo: string; valor: number; cor: string; icone: 'visibility' | 'schedule' | 'block' }[] = [
    { id: 'PUBLICADO', rotulo: 'Publicados', valor: publicados, cor: cores.sucesso, icone: 'visibility' },
    { id: 'PENDENTE', rotulo: 'Pendentes', valor: pendentes, cor: cores.aviso, icone: 'schedule' },
    { id: 'INATIVO', rotulo: 'Inativos', valor: inativos, cor: cores.onSurfaceVariant, icone: 'block' },
  ];

  const filtros: { id: FiltroEstado; rotulo: string; contagem: number }[] = [
    { id: 'TODOS', rotulo: 'Todos', contagem: locais?.length ?? 0 },
    { id: 'PUBLICADO', rotulo: 'Publicados', contagem: publicados },
    { id: 'PENDENTE', rotulo: 'Pendentes', contagem: pendentes },
    { id: 'INATIVO', rotulo: 'Inativos', contagem: inativos },
  ];

  return (
    <Tela modo="aba">
      {/* Cabeçalho do workspace */}
      <View style={{ gap: espaco.sm }}>
        <Etiqueta
          texto={nomesPerfil[perfil]}
          cor={cores.onSecondaryFixed}
          fundo={cores.secondaryFixed}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: espaco.sm }}>
          <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
            <Text style={[tipo.headlineLg, { color: cores.onSurface }]} accessibilityRole="header">
              Olá, {primeiroNome}
            </Text>
            <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>
              Acompanhe o status e gerencie os locais no seu escopo.
            </Text>
          </View>
          {perfil === 'AdministradorPlataforma' ? (
            <View style={{ flexDirection: 'row', gap: espaco.base, flexWrap: 'wrap' }}>
              <Botao
                texto="Eventos"
                icone="event"
                tipo="contorno"
                compacto
                onPress={() => ir({ nome: 'eventos' })}
              />
              <Botao
                texto="Novo equipamento"
                icone="add"
                tipo="pilula"
                compacto
                onPress={() => ir({ nome: 'formEquipamento' })}
              />
            </View>
          ) : null}
        </View>
      </View>

      {/* KPIs interativos */}
      {locais ? (
        <View style={{ flexDirection: 'row', gap: espaco.base }}>
          {metricas.map((m) => {
            const ativo = filtro === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => setFiltro((atual) => (atual === m.id ? 'TODOS' : m.id))}
                accessibilityRole="button"
                accessibilityState={{ selected: ativo }}
                style={({ pressed }) => ({
                  flex: 1,
                  backgroundColor: ativo ? cores.secondaryFixed : cores.surfaceContainerLowest,
                  borderRadius: raio.card,
                  padding: 14,
                  gap: 6,
                  borderWidth: 1,
                  borderColor: ativo ? cores.primary : cores.outlineVariant,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Icone nome={m.icone} tamanho={18} cor={m.cor} />
                  <Text style={[tipo.headlineMd, { color: cores.onSurface, fontFamily: fonte.negrito }]}>
                    {m.valor}
                  </Text>
                </View>
                <Text style={[tipo.captionSm, { color: cores.onSurfaceVariant }]}>{m.rotulo}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* Filtros rápidos quando há mais de 1 local */}
      {locais && locais.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: espaco.base }}
        >
          {filtros.map((f) => (
            <Chip
              key={f.id}
              texto={`${f.rotulo} (${f.contagem})`}
              selecionado={filtro === f.id}
              compacto
              onPress={() => setFiltro(f.id)}
            />
          ))}
        </ScrollView>
      ) : null}

      <MensagemErro erro={erro} />
      {!locais && !erro ? <Carregando /> : null}

      {locais && locais.length === 0 ? (
        <EstadoVazio
          icone="storefront"
          titulo="Nenhum local vinculado"
          descricao={
            sessao?.aviso ??
            'Esta conta administrativa não possui equipamentos ou estabelecimentos vinculados no momento.'
          }
        />
      ) : null}

      {locais && locais.length > 0 && locaisFiltrados.length === 0 ? (
        <EstadoVazio
          icone="filter-list-off"
          titulo="Nenhum local neste filtro"
          descricao="Não há cadastros com este estado. Limpe o filtro para ver todos os locais."
          acaoTexto="Ver todos os locais"
          onAcao={() => setFiltro('TODOS')}
        />
      ) : null}

      {locaisFiltrados.map((local) => (
        <Cartao key={local.id} estilo={{ padding: 0, overflow: 'hidden', gap: 0 }}>
          {/* Cabeçalho do local */}
          <View style={{ flexDirection: 'row', gap: espaco.sm, padding: espaco.margem }}>
            {local.imagens[0] ? (
              <Image
                source={{ uri: local.imagens[0].url }}
                style={{ width: 68, height: 68, borderRadius: raio.xl, backgroundColor: cores.surfaceContainerHigh }}
                resizeMode="cover"
                accessibilityLabel={`Foto de ${local.nome}`}
              />
            ) : (
              <View
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: raio.xl,
                  backgroundColor: cores.secondaryFixed,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icone nome={iconeCategoria(local.categorias)} tamanho={24} cor={cores.primary} />
              </View>
            )}

            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                <Text style={[tipo.titleMd, { color: cores.onSurface, flex: 1 }]} numberOfLines={2}>
                  {local.nome}
                </Text>
              </View>
              <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
                {[...local.categorias, local.cidade].join(' · ')}
              </Text>
              <View style={{ marginTop: 2 }}>
                <SeloEstado estado={local.estado as Estado} />
              </View>
            </View>
          </View>

          {/* Pendências claras */}
          {local.estado === 'PENDENTE' && local.pendencias?.length ? (
            <View
              style={{
                flexDirection: 'row',
                gap: 8,
                alignItems: 'flex-start',
                marginHorizontal: espaco.margem,
                marginBottom: espaco.sm,
                padding: 10,
                borderRadius: raio.lg,
                backgroundColor: cores.avisoContainer,
              }}
            >
              <Icone nome="info-outline" tamanho={16} cor={cores.aviso} />
              <Text style={[tipo.caption, { color: cores.aviso, flex: 1 }]}>
                Falta para publicar: {local.pendencias.join(', ')}.
              </Text>
            </View>
          ) : null}

          {/* Rodapé de ações bem hierarquizado */}
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: espaco.base,
              paddingHorizontal: espaco.margem,
              paddingVertical: 12,
              borderTopWidth: 1,
              borderTopColor: cores.outlineVariant,
              backgroundColor: cores.surfaceContainerLow,
            }}
          >
            {perfil === 'AdministradorEquipamento' ? (
              <Botao
                texto="Gerenciar atrações"
                icone="attractions"
                tipo="pilula"
                compacto
                onPress={() => ir({ nome: 'atracoes', equipamento: local })}
              />
            ) : null}

            {perfil === 'AdministradorEstabelecimento' ? (
              <Botao
                texto="Gerenciar ofertas"
                icone="sell"
                tipo="pilula"
                compacto
                onPress={() => ir({ nome: 'ofertas', estabelecimento: local })}
              />
            ) : null}

            {/* UC-090: eventos sediados neste local */}
            <Botao
              texto="Eventos"
              icone="event"
              tipo="pilula"
              compacto
              onPress={() => ir({ nome: 'eventos', sede: local })}
            />

            {local.estado === 'PUBLICADO' ? (
              <Botao
                texto="Ver público"
                icone="visibility"
                tipo="contorno"
                compacto
                onPress={() => ir({ nome: 'perfil', localId: local.id })}
              />
            ) : null}

            {perfil === 'AdministradorPlataforma' ? (
              <>
                {local.estado === 'INATIVO' ? (
                  <>
                    <Botao
                      texto="Reativar"
                      icone="restart-alt"
                      tipo="secundario"
                      compacto
                      onPress={() => setPedido({ local, acao: 'reativar' })}
                    />
                    {/* Mantido para demonstrar a transição inválida INATIVO → PUBLICADO do ST03 */}
                    <Botao
                      texto="Publicar (ST03)"
                      icone="block"
                      tipo="contorno"
                      compacto
                      onPress={() => setPedido({ local, acao: 'publicar' })}
                    />
                  </>
                ) : (
                  <>
                    {local.estado === 'PENDENTE' ? (
                      <Botao
                        texto="Publicar"
                        icone="publish"
                        tipo="secundario"
                        compacto
                        onPress={() => setPedido({ local, acao: 'publicar' })}
                      />
                    ) : null}
                    <Botao
                      texto="Desativar"
                      icone="block"
                      tipo="texto"
                      compacto
                      onPress={() => setPedido({ local, acao: 'desativar' })}
                    />
                  </>
                )}
              </>
            ) : null}
          </View>
        </Cartao>
      ))}

      <Confirmacao
        visivel={pedido !== null}
        titulo={`${pedido?.acao === 'desativar' ? 'Desativar' : pedido?.acao === 'reativar' ? 'Reativar' : 'Publicar'} local`}
        mensagem={
          pedido?.acao === 'desativar'
            ? `“${pedido.local.nome}” e os conteúdos vinculados saem da exibição pública.`
            : `Confirmar a ação em “${pedido?.local.nome}”?`
        }
        textoConfirmar="Confirmar"
        varianteConfirmar={pedido?.acao === 'desativar' ? 'perigo' : 'primario'}
        onConfirmar={mudarEstado}
        onCancelar={() => setPedido(null)}
      />
    </Tela>
  );
}
