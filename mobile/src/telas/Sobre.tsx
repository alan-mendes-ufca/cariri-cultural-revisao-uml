// Transparência sobre os dados exibidos (RN-081): de onde vêm os locais e as fotos.
import { Linking, Text } from 'react-native';
import { Cartao, Icone, Tela } from '../componentes';
import { espaco, tipo, useTema } from '../tema';
import { CREDITO_CAPA } from '../visual';

export default function Sobre() {
  const { cores } = useTema();
  const T = ({ children }: { children: string }) => <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>{children}</Text>;
  return (
    <Tela eyebrow="TRANSPARÊNCIA" titulo="Sobre os dados e fotos">
      <Cartao estilo={{ gap: espaco.sm }}>
        <Icone nome="place" cor={cores.primary} />
        <Text style={[tipo.labelMd, { color: cores.onSurface }]}>Locais reais, com fonte citada</Text>
        <T>
          Os locais são reais e foram levantados em reportagens (Diário do Nordeste, O Povo, CNN Brasil), na Wikipédia, em
          publicações da URCA e no agregador Wanderlog. Cada perfil mostra a fonte e, quando não há data de verificação, um aviso
          de procedência. Confirme horários antes de ir.
        </T>
        <T>
          Locais sem fotos suficientes, sem horário confirmado ou em reforma ficam fora da busca até os dados serem completados.
        </T>
      </Cartao>
      <Cartao estilo={{ gap: espaco.sm }}>
        <Icone nome="photo-library" cor={cores.primary} />
        <Text style={[tipo.labelMd, { color: cores.onSurface }]}>Fotos do Wikimedia Commons</Text>
        <T>
          As fotos têm licença livre (domínio público, CC BY ou CC BY-SA), com autor e licença na legenda. Nos restaurantes não há
          fotos livres do próprio local: as imagens são ilustrativas, de pratos típicos da culinária nordestina.
        </T>
        <T>{`Capa: ${CREDITO_CAPA}.`}</T>
        <Text
          style={[tipo.labelMd, { color: cores.primary }]}
          accessibilityRole="link"
          onPress={() => Linking.openURL('https://commons.wikimedia.org')}
        >
          commons.wikimedia.org
        </Text>
      </Cartao>
      <Cartao estilo={{ gap: espaco.sm }}>
        <Icone nome="sell" cor={cores.primary} />
        <Text style={[tipo.labelMd, { color: cores.onSurface }]}>Ofertas de demonstração</Text>
        <T>As ofertas exibidas são fictícias, criadas só para demonstrar o trabalho. Não são promoções reais dos estabelecimentos.</T>
      </Cartao>
    </Tela>
  );
}
