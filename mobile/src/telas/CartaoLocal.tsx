// Cartão editorial de local: foto limpa com selo translúcido de categoria,
// botão rápido de salvar/favoritar (irmão do Pressable principal, sem aninhamento)
// e hierarquia tipográfica clara.
import { Image, Pressable, Text, View } from 'react-native';
import type { LocalResumo } from '../api';
import { Cartao, Icone } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, fonte, raio, tipo, useTema } from '../tema';
import { iconeCategoria, nomesTipo } from '../visual';

export default function CartaoLocal({
  local,
  onPress,
  compacto,
  ocultarSalvar,
}: {
  local: LocalResumo;
  onPress: () => void;
  compacto?: boolean;
  ocultarSalvar?: boolean;
}) {
  const { cores } = useTema();
  const { estaSalvo, alternarSalvo, sessao } = useApp();
  const salvo = estaSalvo(local.id);
  const mostrarSalvar = !ocultarSalvar && !sessao;

  return (
    <Cartao
      estilo={{
        padding: 0,
        overflow: 'hidden',
        gap: 0,
        position: 'relative',
        width: compacto ? 268 : undefined,
      }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}
      >
        <View style={{ position: 'relative' }}>
          {local.imagem ? (
            <Image
              source={{ uri: local.imagem }}
              style={{
                width: '100%',
                height: compacto ? 156 : 196,
                backgroundColor: cores.surfaceContainerHigh,
              }}
              resizeMode="cover"
              accessibilityLabel={`Foto de ${local.nome}`}
            />
          ) : (
            <View
              style={{
                height: compacto ? 156 : 196,
                backgroundColor: cores.surfaceContainerHigh,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icone nome={iconeCategoria(local.categorias)} tamanho={34} cor={cores.outline} />
            </View>
          )}

          {/* Selo discreto da categoria sobre a foto */}
          {local.categorias.length ? (
            <View
              style={{
                position: 'absolute',
                top: 12,
                left: 12,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                backgroundColor: 'rgba(20, 15, 14, 0.72)',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: raio.pilula,
              }}
            >
              <Icone nome={iconeCategoria(local.categorias)} tamanho={13} cor="#FFFFFF" />
              <Text style={[tipo.captionSm, { color: '#FFFFFF', letterSpacing: 0.2 }]}>{local.categorias.join(' · ')}</Text>
            </View>
          ) : null}
        </View>

        <View style={{ padding: espaco.margem, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icone nome="location-on" tamanho={14} cor={cores.primary} />
            <Text style={[tipo.caption, { color: cores.onSurfaceVariant, fontFamily: fonte.semi }]}>
              {local.cidade}
            </Text>
            <Text style={[tipo.caption, { color: cores.outline }]}>·</Text>
            <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
              {nomesTipo[local.tipo_local]}
            </Text>
          </View>

          <Text
            style={[
              tipo.titleMd,
              {
                color: cores.onSurface,
                fontFamily: fonte.negrito,
                minHeight: compacto ? 46 : undefined,
              },
            ]}
            numberOfLines={2}
          >
            {local.nome}
          </Text>

          {!compacto && local.descricao ? (
            <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]} numberOfLines={2}>
              {local.descricao}
            </Text>
          ) : null}
        </View>
      </Pressable>

      {/* Botão de salvar fora do Pressable principal para evitar eventos aninhados */}
      {mostrarSalvar ? (
        <Pressable
          onPress={() => alternarSalvo(local)}
          accessibilityRole="button"
          accessibilityLabel={salvo ? `Remover ${local.nome} dos salvos` : `Salvar ${local.nome}`}
          hitSlop={8}
          style={({ pressed }) => ({
            position: 'absolute',
            top: 10,
            right: 10,
            zIndex: 2,
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: salvo ? cores.primaryContainer : 'rgba(20, 15, 14, 0.58)',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Icone nome={salvo ? 'bookmark' : 'bookmark-border'} tamanho={19} cor="#FFFFFF" />
        </Pressable>
      ) : null}
    </Cartao>
  );
}
