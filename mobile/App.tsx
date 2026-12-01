import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  useFonts,
} from '@expo-google-fonts/montserrat';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { ProvedorApp, useApp } from './src/navegacao';
import { ProvedorTema, useTema } from './src/tema';
import Atracoes from './src/telas/Atracoes';
import Conta from './src/telas/Conta';
import Explorar from './src/telas/Explorar';
import FormAtracao from './src/telas/FormAtracao';
import FormEquipamento from './src/telas/FormEquipamento';
import FormOferta from './src/telas/FormOferta';
import Inicio from './src/telas/Inicio';
import Login from './src/telas/Login';
import Ofertas from './src/telas/Ofertas';
import Painel from './src/telas/Painel';
import Perfil from './src/telas/Perfil';
import Sobre from './src/telas/Sobre';

function Roteador() {
  const { rota, profundidade } = useApp();
  switch (rota.nome) {
    case 'inicio':
      return <Inicio />;
    case 'explorar':
      // key: ao trocar de aba ou de filtro inicial, a tela recomeça do zero
      return <Explorar key={`${rota.termo ?? ''}|${rota.categoria ?? ''}|${profundidade}`} termoInicial={rota.termo} categoriaInicial={rota.categoria} />;
    case 'perfil':
      return <Perfil localId={rota.localId} />;
    case 'login':
      return <Login />;
    case 'painel':
      return <Painel />;
    case 'conta':
      return <Conta />;
    case 'atracoes':
      return <Atracoes equipamento={rota.equipamento} />;
    case 'formAtracao':
      return <FormAtracao equipamento={rota.equipamento} atracao={rota.atracao} />;
    case 'ofertas':
      return <Ofertas estabelecimento={rota.estabelecimento} />;
    case 'formOferta':
      return <FormOferta estabelecimento={rota.estabelecimento} oferta={rota.oferta} />;
    case 'formEquipamento':
      return <FormEquipamento />;
    case 'sobre':
      return <Sobre />;
  }
}

function BarraDeStatus() {
  const { escuro } = useTema();
  return <StatusBar style={escuro ? 'light' : 'dark'} />;
}

export default function App() {
  const [fontesCarregadas, erroFontes] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
  });

  // Se a fonte falhar, segue com a fonte do sistema em vez de travar no carregamento.
  if (!fontesCarregadas && !erroFontes) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="rgb(162, 5, 19)" />
      </View>
    );
  }

  return (
    <ProvedorTema>
      <ProvedorApp>
        <BarraDeStatus />
        <Roteador />
      </ProvedorApp>
    </ProvedorTema>
  );
}
