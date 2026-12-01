// Aba "Salvos" do visitante: lista de locais guardados para organizar a visita.
import { View } from 'react-native';
import { EstadoVazio, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco } from '../tema';
import CartaoLocal from './CartaoLocal';

export default function Salvos() {
  const { salvos, ir, trocarAba } = useApp();

  return (
    <Tela
      modo="aba"
      eyebrow="SEU ROTEIRO"
      titulo="Locais salvos"
      subtitulo={
        salvos.length > 0
          ? `${salvos.length} ${salvos.length === 1 ? 'lugar guardado' : 'lugares guardados'} para sua próxima visita no Cariri.`
          : 'Salve espaços culturais e restaurantes para consultar com rapidez.'
      }
    >
      {salvos.length === 0 ? (
        <EstadoVazio
          icone="bookmark-border"
          titulo="Nenhum local salvo ainda"
          descricao="Toque no ícone de marcador nos museus, monumentos e restaurantes que você deseja visitar."
          acaoTexto="Explorar o Cariri"
          onAcao={() => trocarAba({ nome: 'explorar' })}
        />
      ) : (
        <View style={{ gap: espaco.stack }}>
          {salvos.map((local) => (
            <CartaoLocal
              key={local.id}
              local={local}
              onPress={() => ir({ nome: 'perfil', localId: local.id })}
            />
          ))}
        </View>
      )}
    </Tela>
  );
}
