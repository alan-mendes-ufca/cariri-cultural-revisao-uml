// UC-038 / SEQ03: Fluxo dedicado de autenticação administrativa.
// Sem barra inferior, acessível via Conta → "Acessar como gestor".
import { useState } from 'react';
import { Text, View } from 'react-native';
import { api } from '../api';
import { Botao, Campo, Cartao, Icone, MensagemErro, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, tipo, useTema } from '../tema';

export default function Login() {
  const { entrar, voltar, podeVoltar, trocarAba } = useApp();
  const { cores } = useTema();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<unknown>(null);
  const [enviando, setEnviando] = useState(false);

  const voltarParaVisitante = () => {
    if (podeVoltar) voltar();
    else trocarAba({ nome: 'inicio' });
  };

  async function enviar() {
    setEnviando(true);
    setErro(null);
    try {
      const { token, administrador, aviso } = await api.login(email.trim(), senha);
      entrar({ token, administrador, aviso });
    } catch (e) {
      setErro(e);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tela modo="foco" rotuloVoltar="Voltar ao guia" onVoltar={voltarParaVisitante} centralizado>
      <View style={{ alignItems: 'center', gap: espaco.sm, marginBottom: espaco.base }}>
        <View
          style={{
            width: 68,
            height: 68,
            borderRadius: 22,
            backgroundColor: cores.secondaryFixed,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icone nome="admin-panel-settings" tamanho={34} cor={cores.primary} />
        </View>
        <Text style={[tipo.headlineLg, { color: cores.onSurface, textAlign: 'center' }]}>
          Acesso do Gestor
        </Text>
        <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant, textAlign: 'center', maxWidth: 360 }]}>
          Entre com sua conta de administrador da plataforma, de equipamento cultural ou de estabelecimento gastronômico.
        </Text>
      </View>

      <Cartao estilo={{ gap: espaco.stack, padding: espaco.md }}>
        <Campo
          rotulo="E-mail"
          icone="mail-outline"
          placeholder="gestor@cariri.test"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          returnKeyType="next"
        />
        <Campo
          rotulo="Senha"
          icone="lock-outline"
          placeholder="Digite sua senha"
          value={senha}
          onChangeText={setSenha}
          ocultavel
          onSubmitEditing={enviar}
          returnKeyType="go"
        />
        <MensagemErro erro={erro} />
        <Botao
          texto={enviando ? 'Entrando…' : 'Entrar no painel'}
          icone="login"
          onPress={enviar}
          carregando={enviando}
          desabilitado={enviando}
        />
      </Cartao>

      <View style={{ alignItems: 'center', gap: 6, marginTop: espaco.base }}>
        <Text style={[tipo.caption, { color: cores.onSurfaceVariant, textAlign: 'center' }]}>
          Visitantes não precisam fazer login para explorar o guia.
        </Text>
        <Botao
          texto="Continuar explorando como visitante"
          tipo="texto"
          onPress={voltarParaVisitante}
        />
      </View>
    </Tela>
  );
}
