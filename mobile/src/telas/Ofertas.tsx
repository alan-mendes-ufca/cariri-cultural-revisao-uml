// Ofertas do estabelecimento em todos os estados do ST02, e remoção (UC-046).
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api, Oferta, PerfilLocal } from '../api';
import { Aviso, Botao, Carregando, Cartao, Confirmacao, Icone, MensagemErro, SeloEstado, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, tipo, useTema } from '../tema';
import { dataBr } from '../visual';

export default function Ofertas({ estabelecimento }: { estabelecimento: PerfilLocal }) {
  const { sessao, ir, rota } = useApp();
  const { cores } = useTema();
  const [ofertas, setOfertas] = useState<Oferta[] | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  const [remover, setRemover] = useState<Oferta | null>(null);

  const carregar = useCallback(async () => {
    try {
      setOfertas(await api.ofertas(sessao!.token, estabelecimento.id));
    } catch (e) {
      setErro(e);
    }
  }, [sessao, estabelecimento.id]);

  useEffect(() => {
    if (rota.nome === 'ofertas') carregar();
  }, [carregar, rota]);

  async function confirmarRemocao() {
    if (!remover) return;
    setErro(null);
    try {
      await api.removerOferta(sessao!.token, remover.id);
      await carregar();
    } catch (e) {
      setErro(e);
    } finally {
      setRemover(null);
    }
  }

  return (
    <Tela eyebrow="DASHBOARD DE GESTÃO" titulo={estabelecimento.nome} subtitulo="Divulgue promoções, eventos e produtos especiais.">
      {estabelecimento.estado === 'INATIVO' && (
        <Aviso icone="block" texto="Este estabelecimento está inativo: novas ofertas ficam pendentes (RN-071, RN-072)." />
      )}
      <View style={{ flexDirection: 'row', gap: espaco.base, flexWrap: 'wrap' }}>
        {estabelecimento.estado === 'PUBLICADO' && (
          <Botao texto="Ver público" icone="visibility" tipo="contorno" onPress={() => ir({ nome: 'perfil', localId: estabelecimento.id })} />
        )}
        <Botao texto="Nova oferta" icone="add" tipo="pilula" onPress={() => ir({ nome: 'formOferta', estabelecimento })} />
      </View>
      <MensagemErro erro={erro} />
      {!ofertas && !erro && <Carregando />}
      {ofertas?.length === 0 && <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant }]}>Nenhuma oferta cadastrada.</Text>}
      {ofertas?.map((o) => (
        <Cartao key={o.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: espaco.base }}>
            <Text style={[tipo.labelMd, { color: cores.onSurface, fontSize: 16, flex: 1 }]}>{o.titulo}</Text>
            <SeloEstado estado={o.estado} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icone nome="event" tamanho={16} cor={cores.onSurfaceVariant} />
            <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
              {dataBr(o.inicio_validade)} a {dataBr(o.fim_validade)}
              {o.estado === 'PUBLICADO' && !o.vigente ? ' · ainda não começou' : ''}
            </Text>
          </View>
          {o.estado === 'PENDENTE' && o.pendencias?.length ? (
            <Text style={[tipo.caption, { color: cores.aviso }]}>Falta para publicar: {o.pendencias.join(', ')}.</Text>
          ) : null}
          {o.estado === 'ARQUIVADO' && <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>Validade encerrada (RN-073).</Text>}
          <View style={{ flexDirection: 'row', gap: espaco.base, marginTop: 4 }}>
            {/* Edição de ARQUIVADO/INATIVO fica disponível de propósito: a API bloqueia (transição inválida do ST02). */}
            <Botao texto="Editar" icone="edit" tipo="contorno" onPress={() => ir({ nome: 'formOferta', estabelecimento, oferta: o })} />
            {o.estado !== 'INATIVO' && o.estado !== 'ARQUIVADO' && (
              <Botao texto="Remover" icone="delete-outline" tipo="texto" onPress={() => setRemover(o)} />
            )}
          </View>
        </Cartao>
      ))}
      <Confirmacao
        visivel={remover !== null}
        titulo="Remover oferta"
        mensagem={`“${remover?.titulo}” sai da exibição pública. O conteúdo anterior fica guardado (RN-075).`}
        textoConfirmar="Remover"
        onConfirmar={confirmarRemocao}
        onCancelar={() => setRemover(null)}
      />
    </Tela>
  );
}
