// UC-006 / SEQ08: perfil consolidado do local, com status de funcionamento
// (isOpenAt, A1 horário excepcional) e alerta de procedência (E2).
import { useEffect, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { api, PerfilLocal } from '../api';
import { Aviso, Carregando, Cartao, cores, estilos, MensagemErro, Tela } from '../componentes';

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function Linha({ rotulo, valor }: { rotulo: string; valor?: string | number | null }) {
  if (valor === null || valor === undefined || valor === '') return null;
  return (
    <View style={{ gap: 2 }}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <Text style={estilos.texto}>{String(valor)}</Text>
    </View>
  );
}

const reais = (v?: number | null) => (v === null || v === undefined ? null : v === 0 ? 'Gratuito' : `R$ ${v.toFixed(2)}`);

export default function Perfil({ localId }: { localId: number }) {
  const [local, setLocal] = useState<PerfilLocal | null>(null);
  const [erro, setErro] = useState<unknown>(null);

  useEffect(() => {
    api.perfil(localId).then(setLocal).catch(setErro);
  }, [localId]);

  if (erro) {
    return (
      <Tela titulo="Perfil indisponível">
        <MensagemErro erro={erro} />
      </Tela>
    );
  }
  if (!local) {
    return (
      <Tela titulo="Carregando…">
        <Carregando />
      </Tela>
    );
  }

  const d = new Date();
  const hoje = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const excepcionalHoje = local.horarios.find((h) => h.excepcional && h.data === hoje);

  return (
    <Tela titulo={local.nome}>
      <Text style={estilos.texto}>
        {local.categoria} · {local.cidade}
      </Text>

      <ScrollView horizontal contentContainerStyle={{ gap: 8 }} showsHorizontalScrollIndicator={false}>
        {local.imagens.map((img) => (
          // E3: se uma imagem falhar, as outras e o texto continuam visíveis.
          <Image
            key={img.id}
            source={{ uri: img.url }}
            style={{ width: 260, height: 160, borderRadius: 12, backgroundColor: cores.linha }}
            accessibilityLabel={img.legenda || `Foto de ${local.nome}`}
          />
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <View
          style={{
            backgroundColor: local.aberto_agora ? cores.verde : cores.cinza,
            borderRadius: 999,
            paddingHorizontal: 12,
            paddingVertical: 4,
          }}
        >
          <Text style={{ color: '#FFFDF9', fontWeight: '700' }}>{local.aberto_agora ? 'Aberto agora' : 'Fechado agora'}</Text>
        </View>
        {excepcionalHoje && local.tipo_local !== 'Evento' ? (
          <Text style={estilos.texto}>Horário especial hoje: {excepcionalHoje.abertura}–{excepcionalHoje.fechamento}</Text>
        ) : null}
      </View>

      {local.alerta_procedencia ? <Aviso texto={local.alerta_procedencia} /> : null}

      <Text style={estilos.texto}>{local.descricao}</Text>

      <Cartao>
        <Linha rotulo="Endereço" valor={local.endereco} />
        <Linha rotulo="Contato" valor={local.contato} />
        <Linha rotulo="Tipo" valor={local.tipo} />
        <Linha rotulo="Entrada" valor={reais(local.valor_entrada)} />
        <Linha rotulo="Serviços" valor={local.servicos_disponiveis} />
        <Linha rotulo="Cardápio" valor={local.cardapio} />
        <Linha rotulo="Faixa de preços" valor={local.faixa_precos} />
        <Linha rotulo="Couvert artístico" valor={reais(local.couvert_artistico)} />
        <Linha rotulo="Programação musical" valor={local.programacao_musical} />
        <Linha rotulo="Início" valor={local.inicio ? new Date(local.inicio).toLocaleString('pt-BR') : null} />
        <Linha rotulo="Acessibilidade" valor={local.acessibilidade} />
        <Linha rotulo="Para crianças" valor={local.adequacao_infantil} />
        <Linha rotulo="Segurança" valor={local.informacoes_seguranca} />
        <Linha rotulo="Regras do local" valor={local.regras_do_local} />
      </Cartao>

      {local.tipo_local !== 'Evento' && local.horarios.length > 0 && (
        <Cartao>
          <Text style={estilos.subtitulo}>Horários</Text>
          {local.horarios
            .filter((h) => !h.excepcional)
            .map((h, i) => (
              <Text key={i} style={estilos.texto}>
                {DIAS[h.dia_semana ?? 0]}: {h.abertura}–{h.fechamento}
              </Text>
            ))}
        </Cartao>
      )}

      {local.atracoes && local.atracoes.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={estilos.subtitulo}>Atrações</Text>
          {local.atracoes.map((a) => (
            <Cartao key={a.id}>
              <Text style={[estilos.texto, { color: cores.tinta, fontWeight: '700' }]}>{a.titulo}</Text>
              <Text style={estilos.texto}>{a.descricao}</Text>
              <Text style={estilos.texto}>{a.horarios_visitacao}</Text>
            </Cartao>
          ))}
        </View>
      )}

      {local.ofertas && local.ofertas.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={estilos.subtitulo}>Ofertas</Text>
          {local.ofertas.map((o) => (
            <Cartao key={o.id}>
              <Text style={[estilos.texto, { color: cores.tinta, fontWeight: '700' }]}>{o.titulo}</Text>
              <Text style={estilos.texto}>{o.descricao}</Text>
              <Text style={estilos.texto}>Válida até {o.fim_validade.split('-').reverse().join('/')}</Text>
            </Cartao>
          ))}
        </View>
      )}

      <Text style={[estilos.texto, { fontSize: 13 }]}>
        Fonte: {local.fonte_dados || 'não informada'}
        {local.data_ultima_verificacao
          ? ` · verificado em ${local.data_ultima_verificacao.split('-').reverse().join('/')}`
          : ''}
      </Text>
    </Tela>
  );
}
