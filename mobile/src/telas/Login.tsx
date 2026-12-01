// UC-038 / SEQ03: autenticar administrador. Visual da tela de boas-vindas e
// cadastro do protótipo de IHC (cartão central com ícone em círculo rosado).
import { useState } from 'react';
import { Text, View } from 'react-native';
import { api } from '../api';
import { Botao, Campo, Cartao, Icone, MensagemErro, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, tipo, useTema } from '../tema';

export default function Login() {
  const { entrar } = useApp();
  const { cores } = useTema();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    setEnviando(true);
    setErro(null);
    try {
      const { token, administrador } = await api.login(email, senha);
      entrar({ token, administrador });
    } catch (e) {
      setErro(e);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tela>
      <Cartao estilo={{ alignItems: 'stretch', gap: espaco.stack, padding: espaco.md }}>
        <View style={{ alignItems: 'center', gap: espaco.sm }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: cores.secondaryFixed, alignItems: 'center', justifyContent: 'center' }}>
            <Icone nome="storefront" tamanho={30} cor={cores.primary} />
          </View>
          <Text style={[tipo.headlineMd, { color: cores.onSurface }]}>Área do gestor</Text>
          <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant, textAlign: 'center' }]}>
            Acesso dos administradores da plataforma, de equipamentos culturais e de estabelecimentos. Visitantes
            consultam tudo sem login.
          </Text>
        </View>
        <Campo rotulo="E-mail" icone="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Campo rotulo="Senha" icone="lock-outline" value={senha} onChangeText={setSenha} secureTextEntry onSubmitEditing={enviar} />
        <MensagemErro erro={erro} />
        <Botao texto={enviando ? 'Entrando…' : 'Entrar'} icone="login" onPress={enviar} desabilitado={enviando} />
      </Cartao>
    </Tela>
  );
}
