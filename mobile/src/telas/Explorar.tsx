// UC-004 (pesquisar por termo) e UC-005 (filtrar por categoria), com UC-069 na API.
// Quando não há busca ativa, exibe o catálogo publicado completo com filtro rápido
// entre Todos, Cultura e Gastronomia, evitando tela vazia.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { api, Categoria, LocalResumo, ResultadoBusca } from '../api';
import {
  Aviso,
  Botao,
  CampoBusca,
  Carregando,
  Chip,
  EstadoVazio,
  Icone,
  MensagemErro,
  Tela,
  TOPO_SEGURO,
} from '../componentes';
import { FiltroTipo, useApp } from '../navegacao';
import { espaco, fonte, raio, tipo, useTema } from '../tema';
import { iconeCategoria } from '../visual';
import CartaoLocal from './CartaoLocal';

const SUGESTOES_RAPIDAS = ['Padre Cícero', 'Fósseis', 'Baião de dois', 'Horto'];

const ABAS_TIPO: { id: FiltroTipo; rotulo: string; icone: 'apps' | 'museum' | 'restaurant' }[] = [
  { id: 'todos', rotulo: 'Todos', icone: 'apps' },
  { id: 'cultura', rotulo: 'Cultura', icone: 'museum' },
  { id: 'gastronomia', rotulo: 'Gastronomia', icone: 'restaurant' },
];

export default function Explorar({
  termoInicial = '',
  categoriaInicial,
  tipoInicial = 'todos',
  eventosInicial = false,
}: {
  termoInicial?: string;
  categoriaInicial?: string;
  tipoInicial?: FiltroTipo;
  eventosInicial?: boolean;
}) {
  const { ir, sessao, trocarAba } = useApp();
  const { cores } = useTema();
  const [termo, setTermo] = useState(termoInicial);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [selecionadas, setSelecionadas] = useState<string[]>(categoriaInicial ? [categoriaInicial] : []);
  const [tipoFiltro, setTipoFiltro] = useState<FiltroTipo>(tipoInicial);
  const [catalogo, setCatalogo] = useState<LocalResumo[] | null>(null);
  const [resultado, setResultado] = useState<ResultadoBusca | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [carregando, setCarregando] = useState(false);
  const [soEventos, setSoEventos] = useState(eventosInicial);

  // Só a resposta da busca mais recente é aplicada (cliques rápidos nos chips).
  const ultimaBusca = useRef(0);
  const buscar = useCallback(async (t: string, cats: string[]) => {
    const id = ++ultimaBusca.current;
    setSoEventos(false);
    setCarregando(true);
    setErro(null);
    try {
      const resposta = await api.buscar(t, cats);
      if (id === ultimaBusca.current) setResultado(resposta);
    } catch (e) {
      if (id === ultimaBusca.current) setErro(e);
    } finally {
      if (id === ultimaBusca.current) setCarregando(false);
    }
  }, []);

  // UC-009: chip "Eventos" lista a agenda pública inteira, no mesmo formato dos resultados.
  const verEventos = useCallback(async () => {
    const id = ++ultimaBusca.current;
    setSoEventos(true);
    setTermo('');
    setSelecionadas([]);
    setCarregando(true);
    setErro(null);
    try {
      const eventos = await api.agenda();
      if (id === ultimaBusca.current)
        setResultado({ termo: '', categorias: [], total: eventos.length, resultados: eventos, filtros_sem_resultado: [], sugestoes: [] });
    } catch (e) {
      if (id === ultimaBusca.current) setErro(e);
    } finally {
      if (id === ultimaBusca.current) setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (eventosInicial) verEventos();
  }, [eventosInicial, verEventos]);

  useEffect(() => {
    api.categorias().then(setCategorias).catch(setErro);
    api.destaques().then(setCatalogo).catch(() => {});
    if (termoInicial.trim() || categoriaInicial) {
      buscar(termoInicial, categoriaInicial ? [categoriaInicial] : []);
    }
  }, [buscar, termoInicial, categoriaInicial]);

  // UC-005 A1: alterar ou remover um filtro refaz a pesquisa.
  function alternarCategoria(nome: string) {
    const novas = selecionadas.includes(nome)
      ? selecionadas.filter((c) => c !== nome)
      : [...selecionadas, nome];
    setSelecionadas(novas);
    if (termo.trim() || novas.length) buscar(termo, novas);
    else {
      setResultado(null);
      setErro(null);
    }
  }

  function limparFiltros() {
    ++ultimaBusca.current;
    setSoEventos(false);
    setCarregando(false);
    setTermo('');
    setSelecionadas([]);
    setResultado(null);
    setErro(null);
    setTipoFiltro('todos');
  }

  const catalogoFiltrado = (catalogo ?? []).filter((l) => {
    if (tipoFiltro === 'cultura') return l.tipo_local === 'EquipamentoCultural';
    if (tipoFiltro === 'gastronomia') return l.tipo_local === 'EstabelecimentoGastronomico';
    return true;
  });

  const temBuscaAtiva = resultado !== null;

  const cabecalhoFixo = (
    <View
      style={{
        paddingTop: TOPO_SEGURO,
        paddingBottom: 12,
        paddingHorizontal: espaco.container,
        backgroundColor: cores.surfaceContainerLowest,
      }}
    >
      <View style={{ maxWidth: 720, width: '100%', alignSelf: 'center', gap: espaco.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espaco.sm }}>
          <View>
            <Text style={[tipo.headlineMd, { color: cores.onSurface, fontFamily: fonte.negrito }]}>
              {sessao ? 'Catálogo público' : 'Explorar'}
            </Text>
            {sessao ? (
              <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
                Prévia do que visitantes encontram no guia
              </Text>
            ) : null}
          </View>
          {sessao ? (
            <Botao
              texto="Voltar ao painel"
              icone="dashboard"
              tipo="secundario"
              compacto
              onPress={() => trocarAba({ nome: 'painel' })}
            />
          ) : null}
        </View>

        <CampoBusca
          valor={termo}
          aoMudar={setTermo}
          aoEnviar={() => buscar(termo, selecionadas)}
          aoLimpar={() => {
            if (selecionadas.length) buscar('', selecionadas);
            else {
              setResultado(null);
              setErro(null);
            }
          }}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: espaco.base, paddingVertical: 2 }}
        >
          <Chip
            texto="Eventos"
            icone="event"
            selecionado={soEventos}
            compacto
            onPress={() => (soEventos ? limparFiltros() : verEventos())}
          />
          {categorias.map((c) => (
            <Chip
              key={c.id}
              texto={c.nome}
              icone={iconeCategoria(c.nome)}
              selecionado={selecionadas.includes(c.nome)}
              compacto
              onPress={() => alternarCategoria(c.nome)}
            />
          ))}
        </ScrollView>
      </View>
    </View>
  );

  return (
    <Tela modo="aba" cabecalhoFixo={cabecalhoFixo}>
      <MensagemErro erro={erro} />

      {carregando ? <Carregando /> : null}

      {/* Modo de busca / filtros ativos (UC-004 / UC-005) */}
      {temBuscaAtiva ? (
        <View style={{ gap: espaco.stack }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espaco.sm }}>
            <Text
              style={[
                tipo.captionSm,
                { color: cores.onSurfaceVariant, fontFamily: fonte.negrito, letterSpacing: 1 },
              ]}
            >
              {resultado.total} {resultado.total === 1 ? 'RESULTADO' : 'RESULTADOS'}
            </Text>
            <Pressable onPress={limparFiltros} accessibilityRole="button" hitSlop={8}>
              <Text style={[tipo.caption, { color: cores.primary, fontFamily: fonte.semi }]}>
                Limpar filtros
              </Text>
            </Pressable>
          </View>

          {resultado.filtros_sem_resultado.length > 0 ? (
            <Aviso texto={`Nenhum local encontrado para: ${resultado.filtros_sem_resultado.join(', ')}.`} />
          ) : null}

          {resultado.total === 0 ? (
            <View style={{ gap: espaco.sm }}>
              <EstadoVazio
                icone="search-off"
                titulo="Nenhum lugar encontrado"
                descricao="Tente um termo diferente ou explore uma das categorias disponíveis abaixo."
                acaoTexto="Ver todo o catálogo"
                onAcao={limparFiltros}
              />
              {resultado.sugestoes.length > 0 ? (
                <View style={{ gap: espaco.base }}>
                  <Text style={[tipo.labelMd, { color: cores.onSurface }]}>Categorias sugeridas</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.base }}>
                    {resultado.sugestoes.map((cat) => (
                      <Chip
                        key={cat}
                        texto={cat}
                        suave
                        onPress={() => {
                          setTermo('');
                          setSelecionadas([cat]);
                          buscar('', [cat]);
                        }}
                      />
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          ) : (
            resultado.resultados.map((local) => (
              <CartaoLocal
                key={local.id}
                local={local}
                onPress={() => ir({ nome: 'perfil', localId: local.id })}
              />
            ))
          )}
        </View>
      ) : (
        /* Catálogo publicado inicial (sem busca ativa) */
        <View style={{ gap: espaco.stack }}>
          {/* Sugestões rápidas de pesquisa */}
          <View style={{ gap: espaco.base }}>
            <Text
              style={[
                tipo.captionSm,
                { color: cores.onSurfaceVariant, fontFamily: fonte.negrito, letterSpacing: 1 },
              ]}
            >
              BUSCAS POPULARES
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.base }}>
              {SUGESTOES_RAPIDAS.map((s) => (
                <Chip
                  key={s}
                  texto={s}
                  suave
                  compacto
                  onPress={() => {
                    setTermo(s);
                    buscar(s, selecionadas);
                  }}
                />
              ))}
            </View>
          </View>

          {/* Segmento rápido: Todos · Cultura · Gastronomia */}
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: cores.surfaceContainerLow,
              borderRadius: raio.pilula,
              padding: 4,
              borderWidth: 1,
              borderColor: cores.outlineVariant,
            }}
          >
            {ABAS_TIPO.map((aba) => {
              const ativa = tipoFiltro === aba.id;
              return (
                <Pressable
                  key={aba.id}
                  onPress={() => setTipoFiltro(aba.id)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: ativa }}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    paddingVertical: 8,
                    borderRadius: raio.pilula,
                    backgroundColor: ativa ? cores.surfaceContainerLowest : 'transparent',
                  }}
                >
                  <Icone
                    nome={aba.icone}
                    tamanho={16}
                    cor={ativa ? cores.primary : cores.onSurfaceVariant}
                  />
                  <Text
                    style={[
                      tipo.caption,
                      {
                        color: ativa ? cores.primary : cores.onSurfaceVariant,
                        fontFamily: ativa ? fonte.negrito : fonte.medio,
                      },
                    ]}
                  >
                    {aba.rotulo}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {!catalogo && !erro ? <Carregando /> : null}

          {catalogo ? (
            <View style={{ gap: espaco.stack }}>
              <Text
                style={[
                  tipo.captionSm,
                  { color: cores.onSurfaceVariant, fontFamily: fonte.negrito, letterSpacing: 1 },
                ]}
              >
                {catalogoFiltrado.length}{' '}
                {catalogoFiltrado.length === 1 ? 'LOCAL PUBLICADO' : 'LOCAIS PUBLICADOS'}
              </Text>
              {catalogoFiltrado.map((local) => (
                <CartaoLocal
                  key={local.id}
                  local={local}
                  onPress={() => ir({ nome: 'perfil', localId: local.id })}
                />
              ))}
            </View>
          ) : null}
        </View>
      )}
    </Tela>
  );
}
