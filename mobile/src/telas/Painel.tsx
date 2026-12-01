// Painel do administrador: mostra os locais no escopo do perfil (RN-066, RN-067).
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api, PerfilLocal } from '../api';
import { Botao, Carregando, Cartao, Confirmacao, estilos, MensagemErro, SeloEstado, Tela } from '../componentes';
import { useApp } from '../navegacao';

const nomesPerfil = {
  AdministradorPlataforma: 'Administrador da plataforma',
  AdministradorEquipamento: 'Administrador de equipamento cultural',
  AdministradorEstabelecimento: 'Administrador de estabelecimento gastronômico',
};

type AcaoEstado = 'publicar' | 'desativar' | 'reativar';

export default function Painel() {
  const { sessao, ir, sair, rota } = useApp();
  const [locais, setLocais] = useState<PerfilLocal[] | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [pedido, setPedido] = useState<{ local: PerfilLocal; acao: AcaoEstado } | null>(null);

  const carregar = useCallback(async () => {
    if (!sessao) return;
    try {
      setLocais((await api.painel(sessao.token)).locais);
    } catch (e) {
      setErro(e);
    }
  }, [sessao]);

  useEffect(() => {
    if (rota.nome === 'painel') carregar();
  }, [carregar, rota]);

  if (!sessao) return null;
  const perfil = sessao.administrador.perfil;

  async function sairDaConta() {
    try {
      await api.logout(sessao!.token);
    } finally {
      sair();
    }
  }

  // ST03: publicar, desativar e reativar (administrador da plataforma).
  async function mudarEstado() {
    if (!pedido) return;
    setErro(null);
    try {
      await api.mudarEstadoLocal(sessao!.token, pedido.local.id, pedido.acao);
      await carregar();
    } catch (e) {
      setErro(e);
    } finally {
      setPedido(null);
    }
  }

  return (
    <Tela
      titulo={`Olá, ${sessao.administrador.nome}`}
      acao={
        <Pressable onPress={sairDaConta} accessibilityRole="button">
          <Text style={{ color: '#F7F1E8', fontSize: 15 }}>Sair</Text>
        </Pressable>
      }
    >
      <Text style={estilos.texto}>{nomesPerfil[perfil]}</Text>
      {perfil === 'AdministradorPlataforma' && (
        <Botao texto="Cadastrar equipamento cultural" onPress={() => ir({ nome: 'formEquipamento' })} />
      )}
      <MensagemErro erro={erro} />
      {!locais && !erro && <Carregando />}

      {locais?.map((local) => (
        <Cartao key={local.id}>
          <Text style={estilos.subtitulo}>{local.nome}</Text>
          <Text style={estilos.texto}>
            {local.categoria} · {local.cidade}
          </Text>
          <SeloEstado estado={local.estado} />
          {local.pendencias && local.pendencias.length > 0 && local.estado === 'PENDENTE' && (
            <Text style={estilos.texto}>Falta para publicar: {local.pendencias.join(', ')}.</Text>
          )}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            {perfil === 'AdministradorEquipamento' && (
              <Botao texto="Gerenciar atrações" onPress={() => ir({ nome: 'atracoes', equipamento: local })} />
            )}
            {perfil === 'AdministradorEstabelecimento' && (
              <Botao texto="Gerenciar ofertas" onPress={() => ir({ nome: 'ofertas', estabelecimento: local })} />
            )}
            {perfil === 'AdministradorPlataforma' && (
              <>
                {local.estado !== 'INATIVO' && (
                  <Botao texto="Publicar" tipo="secundario" onPress={() => setPedido({ local, acao: 'publicar' })} />
                )}
                {local.estado === 'INATIVO' ? (
                  <>
                    <Botao texto="Reativar" tipo="secundario" onPress={() => setPedido({ local, acao: 'reativar' })} />
                    <Botao
                      texto="Publicar (bloqueado)"
                      tipo="secundario"
                      onPress={() => setPedido({ local, acao: 'publicar' })}
                    />
                  </>
                ) : (
                  <Botao texto="Desativar" tipo="perigo" onPress={() => setPedido({ local, acao: 'desativar' })} />
                )}
              </>
            )}
          </View>
        </Cartao>
      ))}

      <Confirmacao
        visivel={pedido !== null}
        titulo={`${pedido?.acao === 'desativar' ? 'Desativar' : pedido?.acao === 'reativar' ? 'Reativar' : 'Publicar'} local`}
        mensagem={
          pedido?.acao === 'desativar'
            ? `“${pedido.local.nome}” e os conteúdos vinculados saem da exibição pública.`
            : `Confirmar a ação em “${pedido?.local.nome}”?`
        }
        textoConfirmar="Confirmar"
        onConfirmar={mudarEstado}
        onCancelar={() => setPedido(null)}
      />
    </Tela>
  );
}
