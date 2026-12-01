// Cartão de resultado no estilo da tela "Exploração" do protótipo:
// foto larga, título, cidade, descrição curta e etiquetas.
import { Image, Text, View } from 'react-native';
import type { LocalResumo } from '../api';
import { Cartao, Etiqueta, Icone } from '../componentes';
import { espaco, tipo, useTema } from '../tema';
import { nomesTipo } from '../visual';

export default function CartaoLocal({ local, onPress, compacto }: { local: LocalResumo; onPress: () => void; compacto?: boolean }) {
  const { cores } = useTema();
  return (
    <Cartao onPress={onPress} estilo={{ padding: 0, overflow: 'hidden', gap: 0, width: compacto ? 260 : undefined }}>
      {local.imagem ? (
        <Image
          source={{ uri: local.imagem }}
          style={{ width: '100%', height: compacto ? 150 : 190, backgroundColor: cores.surfaceContainerHigh }}
          accessibilityLabel={`Foto de ${local.nome}`}
        />
      ) : (
        <View style={{ height: compacto ? 150 : 190, backgroundColor: cores.surfaceContainerHigh }} />
      )}
      <View style={{ padding: espaco.margem, gap: 6 }}>
        <Text style={[tipo.headlineMd, { color: cores.primary, fontSize: 18, lineHeight: 24, minHeight: compacto ? 48 : undefined }]} numberOfLines={2}>
          {local.nome}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icone nome="location-on" tamanho={16} cor={cores.onSurfaceVariant} />
          <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>{local.cidade}</Text>
        </View>
        {!compacto && local.descricao ? (
          <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]} numberOfLines={2}>
            {local.descricao}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
          {local.categoria ? <Etiqueta texto={local.categoria} cor={cores.onPrimary} fundo={cores.primaryContainer} /> : null}
          <Etiqueta texto={nomesTipo[local.tipo_local]} />
        </View>
      </View>
    </Cartao>
  );
}
