// Home do visitante: vitrine editorial do Cariri com hero imersivo, busca rápida,
// acesso por categorias, destaques e curadoria separada entre Cultura e Gastronomia.
import { useEffect, useState } from 'react';
import { ImageBackground, Pressable, ScrollView, Text, View } from 'react-native';
import { api, Categoria, LocalResumo } from '../api';
import {
  CabecalhoSecao,
  CampoBusca,
  Carregando,
  Cartao,
  Chip,
  Icone,
  MensagemErro,
  Tela,
  TOPO_SEGURO,
} from '../componentes';
import { useApp } from '../navegacao';
import { espaco, fonte, raio, tipo, useTema } from '../tema';
import { CREDITO_CAPA, iconeCategoria, IMAGEM_CAPA } from '../visual';
import CartaoLocal from './CartaoLocal';

export default function Inicio() {
  const { ir, trocarAba } = useApp();
  const { cores } = useTema();
  const [termo, setTermo] = useState('');
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [destaques, setDestaques] = useState<LocalResumo[] | null>(null);
  const [erro, setErro] = useState<unknown>(null);

  useEffect(() => {
    api.categorias().then(setCategorias).catch(setErro);
    api.destaques().then(setDestaques).catch(setErro);
  }, []);

  const cultura = destaques?.filter((l) => l.tipo_local === 'EquipamentoCultural') ?? [];
  const gastronomia = destaques?.filter((l) => l.tipo_local === 'EstabelecimentoGastronomico') ?? [];

  const enviarBusca = () => {
    trocarAba({ nome: 'explorar', termo: termo.trim() || undefined });
  };

  const hero = (
    <ImageBackground
      source={{ uri: IMAGEM_CAPA }}
      style={{ minHeight: 332, justifyContent: 'space-between', backgroundColor: '#4A1F16' }}
      resizeMode="cover"
      accessibilityLabel="Vale verde com igreja e a Chapada do Araripe ao fundo"
    >
      {/* Topo discreto com a marca e atalho para Conta */}
      <View
        style={{
          paddingTop: TOPO_SEGURO,
          paddingHorizontal: espaco.container,
          paddingBottom: espaco.sm,
          backgroundColor: 'rgba(18, 10, 8, 0.28)',
        }}
      >
        <View
          style={{
            maxWidth: 720,
            width: '100%',
            alignSelf: 'center',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: cores.primaryContainer,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icone nome="explore" tamanho={18} cor="#FFFFFF" />
            </View>
            <View>
              <Text style={[tipo.labelMd, { color: '#FFFFFF', fontFamily: fonte.negrito }]}>
                Cariri Cultural
              </Text>
              <Text style={[tipo.captionSm, { color: 'rgba(255,255,255,0.82)', letterSpacing: 0.2 }]}>
                Guia da Chapada do Araripe · CE
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => trocarAba({ nome: 'conta' })}
            accessibilityRole="button"
            accessibilityLabel="Abrir conta e preferências"
            style={({ pressed }) => ({
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: 'rgba(255,255,255,0.2)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.28)',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <Icone nome="person-outline" tamanho={20} cor="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Chamada principal + busca em pílula */}
      <View
        style={{
          backgroundColor: 'rgba(18, 10, 8, 0.52)',
          paddingHorizontal: espaco.container,
          paddingTop: espaco.md,
          paddingBottom: espaco.md,
        }}
      >
        <View style={{ maxWidth: 720, width: '100%', alignSelf: 'center', gap: espaco.sm }}>
          <Text style={[tipo.headlineLg, { color: '#FFFFFF' }]}>
            Onde você quer ir no Cariri?
          </Text>
          <Text style={[tipo.bodyMd, { color: 'rgba(255,255,255,0.88)' }]}>
            Descubra museus, monumentos, centros culturais e a gastronomia regional.
          </Text>
          <View style={{ marginTop: 4 }}>
            <CampoBusca
              valor={termo}
              aoMudar={setTermo}
              aoEnviar={enviarBusca}
              placeholder="Buscar Juazeiro, Crato, fósseis, baião..."
              elevado
            />
          </View>
          <Text style={[tipo.captionSm, { color: 'rgba(255,255,255,0.72)', fontSize: 10, marginTop: 2 }]}>
            {CREDITO_CAPA}
          </Text>
        </View>
      </View>
    </ImageBackground>
  );

  return (
    <Tela modo="aba" topo={hero}>
      {/* Categorias rápidas */}
      {categorias.length > 0 ? (
        <View style={{ gap: espaco.base }}>
          <Text style={[tipo.captionSm, { color: cores.onSurfaceVariant, fontFamily: fonte.negrito, letterSpacing: 1 }]}>
            EXPLORE POR CATEGORIA
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: espaco.base, paddingVertical: 2 }}
          >
            <Chip texto="Eventos" icone="event" onPress={() => trocarAba({ nome: 'explorar', eventos: true })} />
            {categorias.map((c) => (
              <Chip
                key={c.id}
                texto={c.nome}
                icone={iconeCategoria(c.nome)}
                onPress={() => trocarAba({ nome: 'explorar', categoria: c.nome })}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <MensagemErro erro={erro} />
      {!destaques && !erro ? <Carregando /> : null}

      {/* Destaques gerais */}
      {destaques && destaques.length > 0 ? (
        <View style={{ gap: espaco.sm }}>
          <CabecalhoSecao
            titulo="Em destaque"
            subtitulo="Lugares publicados e verificados no guia"
            acaoTexto="Ver todos"
            onAcao={() => trocarAba({ nome: 'explorar', tipoFiltro: 'todos' })}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: espaco.stack, paddingVertical: 4 }}
          >
            {destaques.map((local) => (
              <CartaoLocal
                key={local.id}
                local={local}
                compacto
                onPress={() => ir({ nome: 'perfil', localId: local.id })}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Pilares: Cultura e Gastronomia */}
      {cultura.length > 0 ? (
        <View style={{ gap: espaco.sm, marginTop: espaco.base }}>
          <CabecalhoSecao
            titulo="Cultura e patrimônio"
            subtitulo="Museus, monumentos e memória da região"
            acaoTexto="Explorar"
            onAcao={() => trocarAba({ nome: 'explorar', tipoFiltro: 'cultura' })}
          />
          <View style={{ gap: espaco.sm }}>
            {cultura.map((local) => (
              <CartaoLocal
                key={local.id}
                local={local}
                onPress={() => ir({ nome: 'perfil', localId: local.id })}
              />
            ))}
          </View>
        </View>
      ) : null}

      {gastronomia.length > 0 ? (
        <View style={{ gap: espaco.sm, marginTop: espaco.base }}>
          <CabecalhoSecao
            titulo="Sabores do Cariri"
            subtitulo="Cozinha nordestina e restaurantes regionais"
            acaoTexto="Explorar"
            onAcao={() => trocarAba({ nome: 'explorar', tipoFiltro: 'gastronomia' })}
          />
          <View style={{ gap: espaco.sm }}>
            {gastronomia.map((local) => (
              <CartaoLocal
                key={local.id}
                local={local}
                onPress={() => ir({ nome: 'perfil', localId: local.id })}
              />
            ))}
          </View>
        </View>
      ) : null}

      {/* Selo discreto de transparência sobre dados públicos */}
      <Cartao
        onPress={() => ir({ nome: 'sobre' })}
        estilo={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.sm,
          backgroundColor: cores.surfaceContainerLow,
          marginTop: espaco.base,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: cores.secondaryFixed,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icone nome="verified" tamanho={20} cor={cores.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[tipo.labelMd, { color: cores.onSurface }]}>Dados reais com fonte citada</Text>
          <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
            Veja de onde vêm os locais, horários e fotos do guia.
          </Text>
        </View>
        <Icone nome="chevron-right" tamanho={20} cor={cores.outline} />
      </Cartao>
    </Tela>
  );
}
