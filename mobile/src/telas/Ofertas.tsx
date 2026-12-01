// Ofertas do estabelecimento em todos os estados do ST02, e remoção (UC-046).
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api, Oferta, PerfilLocal } from '../api';
import { Aviso, Botao, Carregando, Cartao, Confirmacao, estilos, MensagemErro, SeloEstado, Tela } from '../componentes';
import { useApp } from '../navegacao';

const data = (iso: string) => iso.split('-').reverse().join('/');

export default function Ofertas({ estabelecimento }: { estabelecimento: PerfilLocal }) {
  const { sessao, ir, rota } = useApp();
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
    <Tela titulo={`Ofertas · ${estabelecimento.nome}`}>
      {estabelecimento.estado === 'INATIVO' && (
        <Aviso texto="Este estabelecimento está inativo: novas ofertas ficam pendentes (RN-071, RN-072)." />
      )}
      <Botao texto="Cadastrar oferta" onPress={() => ir({ nome: 'formOferta', estabelecimento })} />
      <MensagemErro erro={erro} />
      {!ofertas && !erro && <Carregando />}
      {ofertas?.length === 0 && <Text style={estilos.texto}>Nenhuma oferta cadastrada.</Text>}
      {ofertas?.map((o) => (
        <Cartao key={o.id}>
          <Text style={estilos.subtitulo}>{o.titulo}</Text>
          <SeloEstado estado={o.estado} />
          <Text style={estilos.texto}>
            {data(o.inicio_validade)} a {data(o.fim_validade)}
            {o.estado === 'PUBLICADO' && !o.vigente ? ' · ainda não começou' : ''}
          </Text>
          {o.estado === 'PENDENTE' && o.pendencias?.length ? (
            <Text style={estilos.texto}>Falta para publicar: {o.pendencias.join(', ')}.</Text>
          ) : null}
          {o.estado === 'ARQUIVADO' && <Text style={estilos.texto}>Validade encerrada (RN-073).</Text>}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
            {/* Edição de ARQUIVADO/INATIVO fica disponível de propósito: a API bloqueia (transição inválida do ST02). */}
            <Botao texto="Editar" tipo="secundario" onPress={() => ir({ nome: 'formOferta', estabelecimento, oferta: o })} />
            {o.estado !== 'INATIVO' && o.estado !== 'ARQUIVADO' && (
              <Botao texto="Remover" tipo="perigo" onPress={() => setRemover(o)} />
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
