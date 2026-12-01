// UC-004 (pesquisar por termo) e UC-005 (filtrar por categoria), no layout da
// tela "Exploração" do protótipo de IHC. O UC-069 (validação) roda na API;
// a tela mostra o erro devolvido e mantém o resultado anterior.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { api, Categoria, ResultadoBusca } from '../api';
import { Aviso, CampoBusca, Carregando, Chip, MensagemErro, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, fonte, tipo, useTema } from '../tema';
import { iconeCategoria } from '../visual';
import CartaoLocal from './CartaoLocal';

export default function Explorar({ termoInicial = '', categoriaInicial }: { termoInicial?: string; categoriaInicial?: string }) {
  const { ir } = useApp();
  const { cores } = useTema();
  const [termo, setTermo] = useState(termoInicial);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [selecionadas, setSelecionadas] = useState<string[]>(categoriaInicial ? [categoriaInicial] : []);
  const [resultado, setResultado] = useState<ResultadoBusca | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [carregando, setCarregando] = useState(false);

  // Só a resposta da busca mais recente é aplicada (cliques rápidos nos chips).
  const ultimaBusca = useRef(0);
  const buscar = useCallback(async (t: string, cats: string[]) => {
    const id = ++ultimaBusca.current;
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

  useEffect(() => {
    api.categorias().then(setCategorias).catch(setErro);
    if (termoInicial.trim() || categoriaInicial) buscar(termoInicial, categoriaInicial ? [categoriaInicial] : []);
  }, [buscar, termoInicial, categoriaInicial]);

  // UC-005 A1: alterar ou remover um filtro refaz a pesquisa.
  function alternar(nome: string) {
    const novas = selecionadas.includes(nome) ? selecionadas.filter((c) => c !== nome) : [...selecionadas, nome];
    setSelecionadas(novas);
    if (termo.trim() || novas.length) buscar(termo, novas);
    else setResultado(null);
  }

  return (
    <Tela>
      <CampoBusca valor={termo} aoMudar={setTermo} aoEnviar={() => buscar(termo, selecionadas)} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: espaco.base }}>
        {categorias.map((c) => (
          <Chip
            key={c.id}
            texto={c.nome}
            icone={iconeCategoria(c.nome)}
            selecionado={selecionadas.includes(c.nome)}
            onPress={() => alternar(c.nome)}
          />
        ))}
      </ScrollView>

      <MensagemErro erro={erro} />

      {!resultado && !carregando && !erro && (
        <View style={{ gap: espaco.sm }}>
          <Text style={[tipo.labelMd, { color: cores.primary }]}>Sugestões para você</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.base }}>
            {['Padre Cícero', 'Fósseis', 'Baião de dois', 'Artesanato', 'Horto'].map((s) => (
              <Chip
                key={s}
                texto={s}
                suave
                onPress={() => {
                  setTermo(s);
                  buscar(s, selecionadas);
                }}
              />
            ))}
          </View>
        </View>
      )}

      {carregando && <Carregando />}

      {resultado && (
        <View style={{ gap: espaco.stack }}>
          <Text style={[tipo.caption, { color: cores.onSurfaceVariant, fontFamily: fonte.negrito, letterSpacing: 1.2 }]}>
            {resultado.total} {resultado.total === 1 ? 'RESULTADO' : 'RESULTADOS'}
          </Text>
          {resultado.filtros_sem_resultado.length > 0 && (
            <Aviso texto={`Nada encontrado para: ${resultado.filtros_sem_resultado.join(', ')}.`} />
          )}
          {resultado.total === 0 && resultado.sugestoes.length > 0 && (
            <Aviso icone="lightbulb-outline" texto={`Tente outro termo ou uma destas categorias: ${resultado.sugestoes.join(', ')}.`} />
          )}
          {resultado.resultados.map((local) => (
            <CartaoLocal key={local.id} local={local} onPress={() => ir({ nome: 'perfil', localId: local.id })} />
          ))}
        </View>
      )}
    </Tela>
  );
}
