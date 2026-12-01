// UC-038 / SEQ03: autenticar administrador.
import { useState } from 'react';
import { Text } from 'react-native';
import { api } from '../api';
import { Botao, Campo, estilos, MensagemErro, Tela } from '../componentes';
import { useApp } from '../navegacao';

export default function Login() {
  const { entrar } = useApp();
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
    <Tela titulo="Área do administrador">
      <Text style={estilos.texto}>
        Só administradores têm conta. Visitantes consultam tudo sem login.
      </Text>
      <Campo rotulo="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Campo rotulo="Senha" value={senha} onChangeText={setSenha} secureTextEntry onSubmitEditing={enviar} />
      <MensagemErro erro={erro} />
      <Botao texto={enviando ? 'Entrando…' : 'Entrar'} onPress={enviar} desabilitado={enviando} />
    </Tela>
  );
}
