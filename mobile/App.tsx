import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  useFonts,
} from '@expo-google-fonts/montserrat';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { ProvedorApp, Rota, useApp } from './src/navegacao';
import { ProvedorTema, useTema } from './src/tema';
import Atracoes from './src/telas/Atracoes';
import Conta from './src/telas/Conta';
import Eventos from './src/telas/Eventos';
import Explorar from './src/telas/Explorar';
import FormAtracao from './src/telas/FormAtracao';
import FormEquipamento from './src/telas/FormEquipamento';
import FormEvento from './src/telas/FormEvento';
import FormOferta from './src/telas/FormOferta';
import Inicio from './src/telas/Inicio';
import Login from './src/telas/Login';
import Ofertas from './src/telas/Ofertas';
import Painel from './src/telas/Painel';
import Perfil from './src/telas/Perfil';
import Salvos from './src/telas/Salvos';
import Sobre from './src/telas/Sobre';

function renderizarRota(rota: Rota) {
  switch (rota.nome) {
    case 'inicio':
      return <Inicio />;
    case 'explorar':
      return (
        <Explorar
          termoInicial={rota.termo}
          categoriaInicial={rota.categoria}
          tipoInicial={rota.tipoFiltro}
          eventosInicial={rota.eventos}
        />
      );
    case 'salvos':
      return <Salvos />;
    case 'conta':
      return <Conta />;
    case 'perfil':
      return <Perfil localId={rota.localId} />;
    case 'login':
      return <Login />;
    case 'painel':
      return <Painel />;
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
    case 'eventos':
      return <Eventos sede={rota.sede} />;
    case 'formEvento':
      return <FormEvento sede={rota.sede} />;
    case 'sobre':
      return <Sobre />;
  }
}

// Mantém as telas anteriores da pilha montadas (ocultas com display: none)
// para preservar filtros, busca e rolagem ao voltar de um detalhe.
function Roteador() {
  const { pilha } = useApp();
  const topo = pilha.length - 1;
  return (
    <View style={{ flex: 1 }}>
      {pilha.map((quadro, idx) => (
        <View
          key={quadro.chave}
          style={{ flex: 1, display: idx === topo ? 'flex' : 'none' }}
        >
          {renderizarRota(quadro.rota)}
        </View>
      ))}
    </View>
  );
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
