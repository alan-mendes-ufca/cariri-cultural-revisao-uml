// Aba "Perfil" do gestor: dados da conta e saída (expira a sessão).
import { Text, View } from 'react-native';
import { api } from '../api';
import { Botao, Cartao, Icone, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, tipo, useTema } from '../tema';

const nomesPerfil = {
  AdministradorPlataforma: 'Administrador da plataforma',
  AdministradorEquipamento: 'Administrador de equipamento cultural',
  AdministradorEstabelecimento: 'Administrador de estabelecimento gastronômico',
};

export default function Conta() {
  const { sessao, sair } = useApp();
  const { cores } = useTema();
  if (!sessao) return null;

  async function sairDaConta() {
    try {
      await api.logout(sessao!.token);
    } finally {
      sair();
    }
  }

  return (
    <Tela titulo="Perfil do Gestor">
      <Cartao estilo={{ alignItems: 'center', padding: espaco.md, gap: espaco.sm }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: cores.secondaryFixed, alignItems: 'center', justifyContent: 'center' }}>
          <Icone nome="person" tamanho={36} cor={cores.primary} />
        </View>
        <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>{sessao.administrador.nome}</Text>
        <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>{sessao.administrador.email}</Text>
        <Text style={[tipo.labelMd, { color: cores.primary }]}>{nomesPerfil[sessao.administrador.perfil]}</Text>
      </Cartao>
      <Botao texto="Sair da conta" icone="logout" tipo="contorno" onPress={sairDaConta} />
    </Tela>
  );
}
