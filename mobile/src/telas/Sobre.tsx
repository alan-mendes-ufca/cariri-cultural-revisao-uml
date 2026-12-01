// Transparência sobre os dados exibidos (RN-081): de onde vêm os locais e as fotos.
import { Linking, Text, View } from 'react-native';
import { Botao, Cartao, Icone, NomeIcone, Tela } from '../componentes';
import { espaco, tipo, useTema } from '../tema';
import { CREDITO_CAPA } from '../visual';

function BlocoTransparencia({
  icone,
  titulo,
  paragrafos,
  acao,
}: {
  icone: NomeIcone;
  titulo: string;
  paragrafos: string[];
  acao?: { texto: string; onPress: () => void };
}) {
  const { cores } = useTema();
  return (
    <Cartao estilo={{ gap: espaco.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.sm }}>
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            backgroundColor: cores.secondaryFixed,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icone nome={icone} tamanho={20} cor={cores.primary} />
        </View>
        <Text style={[tipo.titleMd, { color: cores.onSurface, flex: 1 }]}>{titulo}</Text>
      </View>
      {paragrafos.map((p, i) => (
        <Text key={i} style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>
          {p}
        </Text>
      ))}
      {acao ? (
        <View style={{ alignItems: 'flex-start', marginTop: 2 }}>
          <Botao texto={acao.texto} icone="open-in-new" tipo="texto" compacto onPress={acao.onPress} />
        </View>
      ) : null}
    </Cartao>
  );
}

export default function Sobre() {
  return (
    <Tela
      modo="interna"
      tituloCabecalho="Sobre os dados e fotos"
      subtituloCabecalho="Transparência e fontes do guia"
    >
      <BlocoTransparencia
        icone="place"
        titulo="Locais reais, com fonte citada"
        paragrafos={[
          'Os locais são reais e foram levantados em reportagens (Diário do Nordeste, O Povo, CNN Brasil), na Wikipédia, em publicações da URCA e no agregador Wanderlog. Cada perfil mostra a fonte e, quando não há data de verificação recente, um aviso de procedência.',
          'Locais sem fotos suficientes, sem horário confirmado ou em reforma ficam fora da busca pública até os dados serem completados.',
        ]}
      />

      <BlocoTransparencia
        icone="photo-library"
        titulo="Fotos do Wikimedia Commons"
        paragrafos={[
          'As fotos têm licença livre (domínio público, CC BY ou CC BY-SA), com autor e licença exibidos na legenda. Nos restaurantes sem foto livre do estabelecimento, as imagens são ilustrativas de pratos típicos da culinária nordestina.',
          `Capa: ${CREDITO_CAPA}.`,
        ]}
        acao={{
          texto: 'Abrir commons.wikimedia.org',
          onPress: () => Linking.openURL('https://commons.wikimedia.org'),
        }}
      />

      <BlocoTransparencia
        icone="sell"
        titulo="Ofertas de demonstração"
        paragrafos={[
          'As ofertas exibidas são fictícias, criadas para demonstrar o fluxo de gestão e validade de promoções do projeto. Não representam promoções comerciais reais dos estabelecimentos.',
        ]}
      />
    </Tela>
  );
}
