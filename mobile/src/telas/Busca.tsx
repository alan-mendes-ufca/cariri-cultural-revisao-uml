// UC-004 (pesquisar por termo) e UC-005 (filtrar por categoria). O UC-069
// (validação dos parâmetros) roda na API; a tela mostra o erro devolvido.
import { useEffect, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { api, Categoria, ResultadoBusca } from '../api';
import { Aviso, Botao, Campo, Carregando, Cartao, cores, estilos, MensagemErro, SeloEstado, Tela } from '../componentes';
import { useApp } from '../navegacao';

const nomesTipo = {
  EquipamentoCultural: 'Equipamento cultural',
  EstabelecimentoGastronomico: 'Estabelecimento gastronômico',
  Evento: 'Evento',
};

export default function Busca() {
  const { ir, sessao } = useApp();
  const [termo, setTermo] = useState('');
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [selecionadas, setSelecionadas] = useState<string[]>([]);
  const [resultado, setResultado] = useState<ResultadoBusca | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    api.categorias().then(setCategorias).catch(setErro);
  }, []);

  async function buscar(t = termo, cats = selecionadas) {
    setCarregando(true);
    setErro(null);
    try {
      setResultado(await api.buscar(t, cats));
    } catch (e) {
      setErro(e); // E1/E2 do UC-069: mantém o resultado anterior
    } finally {
      setCarregando(false);
    }
  }

  // UC-005 A1: alterar ou remover um filtro refaz a pesquisa.
  function alternarCategoria(nome: string) {
    const novas = selecionadas.includes(nome) ? selecionadas.filter((c) => c !== nome) : [...selecionadas, nome];
    setSelecionadas(novas);
    if (termo.trim() || novas.length) buscar(termo, novas);
    else setResultado(null);
  }

  return (
    <Tela
      titulo="O que fazer no Cariri?"
      acao={
        <Pressable onPress={() => ir(sessao ? { nome: 'painel' } : { nome: 'login' })} accessibilityRole="button">
          <Text style={{ color: '#F7F1E8', fontSize: 15 }}>{sessao ? 'Painel' : 'Área do administrador'}</Text>
        </Pressable>
      }
    >
      <Text style={estilos.texto}>Pesquise museus, centros culturais, restaurantes e eventos da região.</Text>
      <Campo
        rotulo="Termo de busca"
        placeholder="Ex.: rabeca, Crato, baião"
        value={termo}
        onChangeText={setTermo}
        onSubmitEditing={() => buscar()}
        returnKeyType="search"
      />
      <Botao texto="Pesquisar" onPress={() => buscar()} />

      <Text style={estilos.rotulo}>Filtrar por categoria</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {categorias.map((c) => {
          const ativa = selecionadas.includes(c.nome);
          return (
            <Pressable
              key={c.id}
              onPress={() => alternarCategoria(c.nome)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: ativa }}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: cores.terracota,
                backgroundColor: ativa ? cores.terracota : 'transparent',
              }}
            >
              <Text style={{ color: ativa ? '#FFFDF9' : cores.terracota, fontWeight: '600' }}>
                {ativa ? '✓ ' : ''}
                {c.nome}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <MensagemErro erro={erro} />
      {carregando && <Carregando />}

      {resultado && (
        <View style={{ gap: 12 }}>
          <Text style={estilos.subtitulo}>
            {resultado.total} {resultado.total === 1 ? 'resultado' : 'resultados'}
          </Text>
          {resultado.filtros_sem_resultado.length > 0 && (
            <Aviso texto={`Nada encontrado para: ${resultado.filtros_sem_resultado.join(', ')}.`} />
          )}
          {resultado.total === 0 && resultado.sugestoes.length > 0 && (
            <Aviso texto={`Tente outro termo ou uma destas categorias: ${resultado.sugestoes.join(', ')}.`} />
          )}
          {resultado.resultados.map((local) => (
            <Cartao key={local.id} onPress={() => ir({ nome: 'perfil', localId: local.id })}>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                {local.imagem ? (
                  <Image source={{ uri: local.imagem }} style={{ width: 84, height: 84, borderRadius: 10 }} accessibilityLabel={`Foto de ${local.nome}`} />
                ) : null}
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={estilos.subtitulo}>{local.nome}</Text>
                  <Text style={estilos.texto}>
                    {nomesTipo[local.tipo_local]} · {local.categoria} · {local.cidade}
                  </Text>
                  <SeloEstado estado={local.estado} />
                </View>
              </View>
            </Cartao>
          ))}
        </View>
      )}
    </Tela>
  );
}
