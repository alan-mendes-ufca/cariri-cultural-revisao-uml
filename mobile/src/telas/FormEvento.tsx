// UC-090: Cadastrar evento. Com sede (administrador do local ou plataforma)
// ou sem sede, como uma feira em praça (só plataforma).
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api, ApiError, Categoria, PerfilLocal } from '../api';
import {
  Aviso,
  Botao,
  Campo,
  Cartao,
  Chip,
  Icone,
  MensagemErro,
  SecaoFormulario,
  SeloEstado,
  Tela,
} from '../componentes';
import { useApp } from '../navegacao';
import { espaco, tipo, useTema } from '../tema';
import { hojeIso, periodoEvento } from '../visual';

// "2026-12-05" + "19:00" no fuso do aparelho → ISO em UTC. Inválido → undefined (a API aponta o campo).
function paraIso(data: string, hora: string) {
  const d = new Date(`${data.trim()}T${hora.trim() || '00:00'}`);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

export default function FormEvento({ sede }: { sede?: PerfilLocal }) {
  const { sessao, voltar } = useApp();
  const { cores } = useTema();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [dados, setDados] = useState({
    nome: '',
    descricao: '',
    cidade: sede?.cidade ?? '',
    endereco: '',
    palavrasChave: '',
    categoriaIds: [] as number[],
    dataInicio: hojeIso(7),
    horaInicio: '19:00',
    dataFim: hojeIso(7),
    horaFim: '22:00',
    programacaoMusical: '',
    fonteDados: '',
  });
  const [erro, setErro] = useState<unknown>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState<PerfilLocal | null>(null);

  useEffect(() => {
    api.categorias().then(setCategorias).catch(setErro);
  }, []);

  const alterar = (campo: keyof typeof dados) => (valor: string) => setDados((d) => ({ ...d, [campo]: valor }));
  const camposComErro = erro instanceof ApiError ? erro.corpo.campos ?? [] : [];

  async function salvar() {
    setErro(null);
    setSalvando(true);
    try {
      setSalvo(
        await api.criarEvento(sessao!.token, {
          nome: dados.nome,
          descricao: dados.descricao,
          cidade: dados.cidade,
          endereco: sede ? undefined : dados.endereco,
          palavrasChave: dados.palavrasChave,
          categoriaIds: dados.categoriaIds,
          inicio: paraIso(dados.dataInicio, dados.horaInicio),
          fim: paraIso(dados.dataFim, dados.horaFim),
          programacaoMusical: dados.programacaoMusical,
          fonteDados: dados.fonteDados,
          localSedeId: sede?.id,
        }),
      );
    } catch (e) {
      setErro(e);
    } finally {
      setSalvando(false);
    }
  }

  if (salvo) {
    const publicado = salvo.estado === 'PUBLICADO';
    return (
      <Tela modo="interna" tituloCabecalho="Evento salvo" subtituloCabecalho={sede?.nome}>
        <Cartao estilo={{ alignItems: 'center', padding: espaco.md, gap: espaco.sm }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: publicado ? cores.sucessoContainer : cores.avisoContainer,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icone nome={publicado ? 'check-circle' : 'schedule'} tamanho={34} cor={publicado ? cores.sucesso : cores.aviso} />
          </View>
          <SeloEstado estado={salvo.estado} />
          <Text style={[tipo.headlineMd, { color: cores.onSurface, textAlign: 'center' }]}>
            {publicado ? 'Evento publicado na agenda' : 'Evento salvo como pendente'}
          </Text>
          <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant, textAlign: 'center' }]}>
            “{salvo.nome}” · {periodoEvento(salvo.inicio, salvo.fim)}. A operação ficou registrada na auditoria.
          </Text>
        </Cartao>
        {!publicado ? <Aviso texto={`Fora da agenda pública até completar: ${salvo.pendencias?.join(', ')}.`} /> : null}
        <Botao texto="Voltar aos eventos" icone="arrow-back" onPress={voltar} />
      </Tela>
    );
  }

  const rodape = (
    <View style={{ maxWidth: 720, width: '100%', alignSelf: 'center', flexDirection: 'row', gap: espaco.sm }}>
      <Botao texto="Cancelar" tipo="contorno" onPress={voltar} estilo={{ flex: 1 }} />
      <Botao
        texto={salvando ? 'Salvando…' : 'Salvar evento'}
        icone="save"
        onPress={salvar}
        carregando={salvando}
        estilo={{ flex: 2 }}
      />
    </View>
  );

  return (
    <Tela
      modo="interna"
      tituloCabecalho="Novo evento"
      subtituloCabecalho={sede ? `Sediado em ${sede.nome}` : 'Evento sem sede'}
      rodape={rodape}
    >
      <SecaoFormulario passo="1" titulo="Identificação" subtitulo="Nome, cidade e categorias do evento.">
        <Campo
          rotulo="Nome do evento *"
          icone="event"
          placeholder="Ex.: Forró pé de serra"
          value={dados.nome}
          onChangeText={alterar('nome')}
          erro={camposComErro.includes('nome')}
        />
        <Campo
          rotulo="Cidade *"
          icone="location-city"
          value={dados.cidade}
          onChangeText={alterar('cidade')}
          erro={camposComErro.includes('cidade')}
        />
        <View style={{ gap: 8 }}>
          <Text style={[tipo.labelMd, { color: camposComErro.includes('categorias') ? cores.error : cores.onSurface }]}>
            Categorias * (uma ou mais)
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.base }}>
            {categorias.map((c) => {
              const ativa = dados.categoriaIds.includes(c.id);
              return (
                <Chip
                  key={c.id}
                  texto={c.nome}
                  compacto
                  selecionado={ativa}
                  onPress={() =>
                    setDados((d) => ({
                      ...d,
                      categoriaIds: ativa ? d.categoriaIds.filter((id) => id !== c.id) : [...d.categoriaIds, c.id],
                    }))
                  }
                />
              );
            })}
          </View>
        </View>
      </SecaoFormulario>

      <SecaoFormulario
        passo="2"
        titulo="Período *"
        subtitulo="Obrigatório. O evento sai da agenda sozinho quando o fim passar (RN-084)."
      >
        <View style={{ flexDirection: 'row', gap: espaco.sm }}>
          <View style={{ flex: 3 }}>
            <Campo
              rotulo="Início (AAAA-MM-DD)"
              icone="event"
              value={dados.dataInicio}
              onChangeText={alterar('dataInicio')}
              erro={camposComErro.includes('inicio')}
            />
          </View>
          <View style={{ flex: 2 }}>
            <Campo
              rotulo="Hora"
              icone="schedule"
              value={dados.horaInicio}
              onChangeText={alterar('horaInicio')}
              erro={camposComErro.includes('inicio')}
            />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: espaco.sm }}>
          <View style={{ flex: 3 }}>
            <Campo
              rotulo="Fim (AAAA-MM-DD)"
              icone="event"
              value={dados.dataFim}
              onChangeText={alterar('dataFim')}
              erro={camposComErro.includes('fim')}
            />
          </View>
          <View style={{ flex: 2 }}>
            <Campo
              rotulo="Hora"
              icone="schedule"
              value={dados.horaFim}
              onChangeText={alterar('horaFim')}
              erro={camposComErro.includes('fim')}
            />
          </View>
        </View>
      </SecaoFormulario>

      <SecaoFormulario
        passo="3"
        titulo="Descrição e programação"
        subtitulo="Sem os dados mínimos, o evento fica salvo como Pendente (A1)."
      >
        <Campo
          rotulo="Descrição"
          placeholder="O que vai acontecer, para quem é..."
          value={dados.descricao}
          onChangeText={alterar('descricao')}
          multiline
        />
        {sede ? (
          <Text style={[tipo.caption, { color: cores.onSurfaceVariant }]}>
            Endereço: o mesmo de {sede.nome}.
          </Text>
        ) : (
          <Campo
            rotulo="Endereço"
            icone="place"
            placeholder="Ex.: Praça Padre Cícero, Centro"
            value={dados.endereco}
            onChangeText={alterar('endereco')}
          />
        )}
        <Campo
          rotulo="Programação musical"
          icone="music-note"
          placeholder="Atrações e horários"
          value={dados.programacaoMusical}
          onChangeText={alterar('programacaoMusical')}
          multiline
        />
        <Campo
          rotulo="Palavras-chave"
          dica="Separe por vírgula (ex.: forró, música ao vivo)."
          icone="sell"
          value={dados.palavrasChave}
          onChangeText={alterar('palavrasChave')}
        />
        <Campo
          rotulo="Fonte dos dados"
          icone="fact-check"
          placeholder="Ex.: organização do evento, cartaz oficial..."
          value={dados.fonteDados}
          onChangeText={alterar('fonteDados')}
        />
      </SecaoFormulario>

      <MensagemErro erro={erro} />
    </Tela>
  );
}
