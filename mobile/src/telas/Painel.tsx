// Painel do administrador no layout do "Painel do Gestor" do protótipo de IHC:
// saudação, botão em pílula e cartões por local. Mostra os locais no escopo do
// perfil (RN-066, RN-067); a plataforma também publica, desativa e reativa (ST03).
import { useCallback, useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { api, PerfilLocal } from '../api';
import { Botao, Carregando, Cartao, Confirmacao, Icone, MensagemErro, SeloEstado, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, fonte, raio, tipo, useTema } from '../tema';
import { iconeCategoria } from '../visual';

const nomesPerfil = {
  AdministradorPlataforma: 'Administrador da plataforma',
  AdministradorEquipamento: 'Administrador de equipamento cultural',
  AdministradorEstabelecimento: 'Administrador de estabelecimento gastronômico',
};

type AcaoEstado = 'publicar' | 'desativar' | 'reativar';

export default function Painel() {
  const { sessao, ir, rota } = useApp();
  const { cores } = useTema();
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
  const publicados = locais?.filter((l) => l.estado === 'PUBLICADO').length ?? 0;
  const pendentes = locais?.filter((l) => l.estado === 'PENDENTE').length ?? 0;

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
      titulo="Painel do Gestor"
      subtitulo={`Bem-vindo de volta, ${sessao.administrador.nome}!\n${nomesPerfil[perfil]}.`}
    >
      {perfil === 'AdministradorPlataforma' && (
        <Botao texto="Novo equipamento cultural" icone="add-business" tipo="pilula" onPress={() => ir({ nome: 'formEquipamento' })} />
      )}

      {locais && (
        <View style={{ flexDirection: 'row', gap: espaco.sm }}>
          {[
            { rotulo: 'PUBLICADOS', valor: publicados, icone: 'visibility' as const },
            { rotulo: 'PENDENTES', valor: pendentes, icone: 'pending-actions' as const },
          ].map((m) => (
            <Cartao key={m.rotulo} estilo={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={[tipo.caption, { color: cores.onSurfaceVariant, fontFamily: fonte.negrito, letterSpacing: 1 }]}>{m.rotulo}</Text>
                <Icone nome={m.icone} cor={cores.primary} />
              </View>
              <Text style={[tipo.displayLg, { color: cores.onSurface }]}>{m.valor}</Text>
            </Cartao>
          ))}
        </View>
      )}

      <MensagemErro erro={erro} />
      {!locais && !erro && <Carregando />}

      {locais?.map((local) => (
        <Cartao key={local.id} estilo={{ padding: 0, overflow: 'hidden', gap: 0 }}>
          <View style={{ flexDirection: 'row', gap: espaco.sm, padding: espaco.margem }}>
            {local.imagens[0] ? (
              <Image source={{ uri: local.imagens[0].url }} style={{ width: 72, height: 72, borderRadius: raio.xl }} accessibilityLabel={`Foto de ${local.nome}`} />
            ) : (
              <View style={{ width: 72, height: 72, borderRadius: raio.xl, backgroundColor: cores.secondaryFixed, alignItems: 'center', justifyContent: 'center' }}>
                <Icone nome={iconeCategoria(local.categoria)} cor={cores.primary} />
              </View>
            )}
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[tipo.labelMd, { color: cores.onSurface, fontSize: 16 }]}>{local.nome}</Text>
              <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
                {local.categoria} · {local.cidade}
              </Text>
              <SeloEstado estado={local.estado} />
            </View>
          </View>
          {local.estado === 'PENDENTE' && local.pendencias?.length ? (
            <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant, paddingHorizontal: espaco.margem }]}>
              Falta para publicar: {local.pendencias.join(', ')}.
            </Text>
          ) : null}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.base, padding: espaco.margem, paddingTop: espaco.sm }}>
            {perfil === 'AdministradorEquipamento' && (
              <Botao texto="Gerenciar atrações" icone="storefront" tipo="pilula" onPress={() => ir({ nome: 'atracoes', equipamento: local })} />
            )}
            {perfil === 'AdministradorEstabelecimento' && (
              <Botao texto="Gerenciar ofertas" icone="sell" tipo="pilula" onPress={() => ir({ nome: 'ofertas', estabelecimento: local })} />
            )}
            {local.estado === 'PUBLICADO' && (
              <Botao texto="Ver público" icone="visibility" tipo="contorno" onPress={() => ir({ nome: 'perfil', localId: local.id })} />
            )}
            {perfil === 'AdministradorPlataforma' && (
              <>
                {local.estado === 'INATIVO' ? (
                  <>
                    <Botao texto="Reativar" icone="restart-alt" tipo="contorno" onPress={() => setPedido({ local, acao: 'reativar' })} />
                    {/* Mantido para demonstrar a transição inválida INATIVO → PUBLICADO do ST03 */}
                    <Botao texto="Publicar (bloqueado)" icone="block" tipo="contorno" onPress={() => setPedido({ local, acao: 'publicar' })} />
                  </>
                ) : (
                  <>
                    {local.estado === 'PENDENTE' && (
                      <Botao texto="Publicar" icone="publish" tipo="contorno" onPress={() => setPedido({ local, acao: 'publicar' })} />
                    )}
                    <Botao texto="Desativar" icone="block" tipo="contorno" onPress={() => setPedido({ local, acao: 'desativar' })} />
                  </>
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
