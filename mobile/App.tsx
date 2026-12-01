import { StatusBar } from 'expo-status-bar';
import { ProvedorApp, useApp } from './src/navegacao';
import Atracoes from './src/telas/Atracoes';
import Busca from './src/telas/Busca';
import FormAtracao from './src/telas/FormAtracao';
import FormEquipamento from './src/telas/FormEquipamento';
import FormOferta from './src/telas/FormOferta';
import Login from './src/telas/Login';
import Ofertas from './src/telas/Ofertas';
import Painel from './src/telas/Painel';
import Perfil from './src/telas/Perfil';

function Roteador() {
  const { rota } = useApp();
  switch (rota.nome) {
    case 'busca':
      return <Busca />;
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
  }
}

export default function App() {
  return (
    <ProvedorApp>
      <StatusBar style="light" />
      <Roteador />
    </ProvedorApp>
  );
}
