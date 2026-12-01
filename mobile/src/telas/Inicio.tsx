// Home do explorador no layout do protótipo de IHC: capa com a pergunta
// "Onde você quer ir no Cariri?", busca em pílula, chips de categoria e destaques.
import { useEffect, useState } from 'react';
import { ImageBackground, Pressable, ScrollView, Text, View } from 'react-native';
import { api, Categoria, LocalResumo } from '../api';
import { CampoBusca, Carregando, Chip, MensagemErro, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, fonte, tipo, useTema } from '../tema';
import { CREDITO_CAPA, iconeCategoria, IMAGEM_CAPA } from '../visual';
import CartaoLocal from './CartaoLocal';

export default function Inicio() {
  const { ir } = useApp();
  const { cores } = useTema();
  const [termo, setTermo] = useState('');
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [destaques, setDestaques] = useState<LocalResumo[] | null>(null);
  const [erro, setErro] = useState<unknown>(null);

  useEffect(() => {
    api.categorias().then(setCategorias).catch(setErro);
    api.destaques().then(setDestaques).catch(setErro);
  }, []);

  const capa = (
    <ImageBackground
      source={{ uri: IMAGEM_CAPA }}
      style={{ height: 320, justifyContent: 'flex-end', backgroundColor: '#5B2A1A' }}
      accessibilityLabel="Vale verde com igreja e a Chapada do Araripe ao fundo"
    >
      <View style={{ backgroundColor: 'rgba(0,0,0,0.35)', padding: espaco.container, paddingBottom: espaco.md, gap: espaco.stack }}>
        <Text style={[tipo.headlineMd, { color: '#FFFFFF', fontFamily: fonte.medio }]}>Onde você quer ir no Cariri?</Text>
        <CampoBusca valor={termo} aoMudar={setTermo} aoEnviar={() => ir({ nome: 'explorar', termo })} elevado />
        <Text style={[tipo.caption, { color: 'rgba(255,255,255,0.8)', fontSize: 10 }]}>{CREDITO_CAPA}</Text>
      </View>
    </ImageBackground>
  );

  return (
    <Tela topo={capa}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: espaco.base }}>
        {categorias.map((c) => (
          <Chip
            key={c.id}
            texto={c.nome}
            icone={iconeCategoria(c.nome)}
            onPress={() => ir({ nome: 'explorar', categoria: c.nome })}
          />
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: espaco.base }}>
        <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>Em destaque</Text>
        <Pressable onPress={() => ir({ nome: 'explorar' })} accessibilityRole="link">
          <Text style={[tipo.labelMd, { color: cores.primary }]}>Ver todos</Text>
        </Pressable>
      </View>

      <MensagemErro erro={erro} />
      {!destaques && !erro && <Carregando />}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: espaco.stack, paddingBottom: espaco.base }}>
        {destaques?.map((local) => (
          <CartaoLocal key={local.id} local={local} compacto onPress={() => ir({ nome: 'perfil', localId: local.id })} />
        ))}
      </ScrollView>
    </Tela>
  );
}
