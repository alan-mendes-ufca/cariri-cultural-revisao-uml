// UC-034 / SEQ07: Cadastrar equipamento cultural (administrador da plataforma),
// organizado em 3 seções claras (Identificação, Descrição/Localização, Funcionamento/Fotos).
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api, ApiError, Categoria, PerfilLocal } from '../api';
import {
  Aviso,
  Botao,
  Campo,
  Cartao,
  Icone,
  MensagemErro,
  SecaoFormulario,
  SeloEstado,
  Tela,
} from '../componentes';
import { useApp } from '../navegacao';
import { espaco, raio, tipo, useTema } from '../tema';
import { hojeIso, iconeCategoria } from '../visual';

export default function FormEquipamento() {
  const { sessao, voltar, trocarAba, podeVoltar } = useApp();
  const cancelar = () => (podeVoltar ? voltar() : trocarAba({ nome: 'painel' }));
  const { cores } = useTema();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [dados, setDados] = useState({
    nome: '',
    cidade: '',
    categoriaIds: [] as number[],
    tipo: '',
    descricao: '',
    endereco: '',
    palavrasChave: '',
    contato: '',
    fonteDados: '',
    abertura: '08:00',
    fechamento: '17:00',
    fotos: '',
  });
  const [erro, setErro] = useState<unknown>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState<PerfilLocal | null>(null);

  useEffect(() => {
    api.categorias().then(setCategorias).catch(setErro);
  }, []);

  const alterar = (campo: keyof typeof dados) => (valor: string) =>
    setDados((d) => ({ ...d, [campo]: valor }));
  const camposComErro = erro instanceof ApiError ? erro.corpo.campos ?? [] : [];

  async function salvar() {
    setErro(null);
    setSalvando(true);
    try {
      const horarios =
        dados.abertura && dados.fechamento
          ? [1, 2, 3, 4, 5, 6].map((diaSemana) => ({
              diaSemana,
              abertura: dados.abertura,
              fechamento: dados.fechamento,
            }))
          : [];
      setSalvo(
        await api.criarEquipamento(sessao!.token, {
          nome: dados.nome,
          cidade: dados.cidade,
          categoriaIds: dados.categoriaIds,
          tipo: dados.tipo,
          descricao: dados.descricao,
          endereco: dados.endereco,
          palavrasChave: dados.palavrasChave,
          contato: dados.contato,
          fonteDados: dados.fonteDados,
          dataUltimaVerificacao: hojeIso(),
          horarios,
          imagens: dados.fotos
            .split('\n')
            .map((u) => u.trim())
            .filter(Boolean),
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
      <Tela
        modo={podeVoltar ? 'interna' : 'aba'}
        tituloCabecalho="Cadastro concluído"
        onVoltar={() => trocarAba({ nome: 'painel' })}
      >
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
            <Icone
              nome={publicado ? 'check-circle' : 'schedule'}
              tamanho={34}
              cor={publicado ? cores.sucesso : cores.aviso}
            />
          </View>
          <SeloEstado estado={salvo.estado} />
          <Text style={[tipo.headlineMd, { color: cores.onSurface, textAlign: 'center' }]}>
            {publicado ? 'Equipamento publicado' : 'Salvo como pendente'}
          </Text>
          <Text style={[tipo.bodyMd, { color: cores.onSurfaceVariant, textAlign: 'center' }]}>
            “{salvo.nome}” foi cadastrado e a operação ficou registrada na auditoria.
          </Text>
        </Cartao>

        {!publicado ? (
          <Aviso
            texto={`Fora da busca pública até completar: ${salvo.pendencias?.join(', ')}.`}
          />
        ) : null}

        <Botao
          texto="Voltar ao painel"
          icone="dashboard"
          onPress={() => trocarAba({ nome: 'painel' })}
        />
      </Tela>
    );
  }

  const acoesRodape = (
    <View
      style={{
        maxWidth: 720,
        width: '100%',
        alignSelf: 'center',
        flexDirection: 'row',
        gap: espaco.sm,
      }}
    >
      <Botao texto="Cancelar" tipo="contorno" onPress={cancelar} estilo={{ flex: 1 }} />
      <Botao
        texto={salvando ? 'Salvando…' : 'Salvar equipamento'}
        icone="save"
        onPress={salvar}
        carregando={salvando}
        estilo={{ flex: 2 }}
      />
    </View>
  );

  return (
    <Tela
      modo={podeVoltar ? 'interna' : 'aba'}
      tituloCabecalho="Novo equipamento"
      subtituloCabecalho="Cadastro de espaço cultural"
      eyebrow={!podeVoltar ? 'CADASTRO DA PLATAFORMA' : undefined}
      titulo={!podeVoltar ? 'Novo equipamento cultural' : undefined}
      subtitulo={!podeVoltar ? 'Preencha os dados em etapas para publicar no guia.' : undefined}
      rodape={podeVoltar ? acoesRodape : undefined}
    >
      <SecaoFormulario
        passo="1"
        titulo="Identificação"
        subtitulo="Nome oficial, cidade e categoria do equipamento."
      >
        <Campo
          rotulo="Nome do equipamento *"
          icone="apartment"
          placeholder="Ex.: Centro Cultural Araripe"
          value={dados.nome}
          onChangeText={alterar('nome')}
          erro={camposComErro.includes('nome')}
        />
        <Campo
          rotulo="Cidade *"
          icone="location-city"
          placeholder="Ex.: Crato, Juazeiro do Norte..."
          value={dados.cidade}
          onChangeText={alterar('cidade')}
          erro={camposComErro.includes('cidade')}
        />

        <View style={{ gap: 8 }}>
          <Text style={[tipo.labelMd, { color: cores.onSurface }]}>Categorias * (uma ou mais)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.base }}>
            {categorias.map((c) => {
              const ativa = dados.categoriaIds.includes(c.id);
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: ativa }}
                  onPress={() =>
                    setDados((d) => ({
                      ...d,
                      categoriaIds: ativa ? d.categoriaIds.filter((id) => id !== c.id) : [...d.categoriaIds, c.id],
                    }))
                  }
                  style={({ pressed }) => ({
                    flexBasis: '47%',
                    flexGrow: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    paddingVertical: 12,
                    paddingHorizontal: 12,
                    borderRadius: raio.xl,
                    borderWidth: ativa || camposComErro.includes('categorias') ? 1.5 : 1,
                    borderColor: ativa
                      ? cores.primary
                      : camposComErro.includes('categorias')
                        ? cores.error
                        : cores.outlineVariant,
                    backgroundColor: ativa ? cores.secondaryFixed : cores.surfaceContainerLow,
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <Icone
                    nome={iconeCategoria(c.nome)}
                    tamanho={19}
                    cor={ativa ? cores.primary : cores.onSurfaceVariant}
                  />
                  <Text
                    style={[
                      tipo.caption,
                      { color: ativa ? cores.primary : cores.onSurface, flex: 1 },
                    ]}
                    numberOfLines={1}
                  >
                    {c.nome}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Campo
          rotulo="Tipo de equipamento"
          icone="category"
          placeholder="Museu, teatro, biblioteca, memorial..."
          value={dados.tipo}
          onChangeText={alterar('tipo')}
        />
      </SecaoFormulario>

      <SecaoFormulario
        passo="2"
        titulo="Descrição e localização"
        subtitulo="Ajude visitantes a entender e encontrar o espaço."
      >
        <Campo
          rotulo="Breve descrição"
          placeholder="Conte o que torna o espaço cultural especial..."
          value={dados.descricao}
          onChangeText={alterar('descricao')}
          multiline
        />
        <Campo
          rotulo="Endereço"
          icone="place"
          placeholder="Rua, número, bairro"
          value={dados.endereco}
          onChangeText={alterar('endereco')}
        />
        <Campo
          rotulo="Palavras-chave"
          dica="Separe por vírgula para facilitar a busca (ex.: artesanato, xilogravura)."
          icone="sell"
          value={dados.palavrasChave}
          onChangeText={alterar('palavrasChave')}
        />
        <Campo
          rotulo="Contato"
          icone="call"
          placeholder="(88) 0000-0000"
          value={dados.contato}
          onChangeText={alterar('contato')}
        />
      </SecaoFormulario>

      <SecaoFormulario
        passo="3"
        titulo="Funcionamento, fonte e fotos"
        subtitulo="Sem os dados mínimos ou 3 fotos reais, o local fica salvo como Pendente."
      >
        <Campo
          rotulo="Fonte dos dados"
          icone="fact-check"
          placeholder="Ex.: Prefeitura, site oficial, reportagem..."
          value={dados.fonteDados}
          onChangeText={alterar('fonteDados')}
        />
        <View style={{ flexDirection: 'row', gap: espaco.sm }}>
          <View style={{ flex: 1 }}>
            <Campo
              rotulo="Abre (seg–sáb)"
              icone="schedule"
              value={dados.abertura}
              onChangeText={alterar('abertura')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Campo
              rotulo="Fecha"
              icone="schedule"
              value={dados.fechamento}
              onChangeText={alterar('fechamento')}
            />
          </View>
        </View>
        <Campo
          rotulo="URLs das fotos reais"
          dica="Uma URL por linha. Para publicação imediata são exigidas pelo menos 3 fotos (RN-014)."
          placeholder="https://..."
          value={dados.fotos}
          onChangeText={alterar('fotos')}
          multiline
          autoCapitalize="none"
        />
      </SecaoFormulario>

      <MensagemErro erro={erro} />

      {!podeVoltar ? (
        <View style={{ flexDirection: 'row', gap: espaco.sm }}>
          <Botao texto="Cancelar" tipo="contorno" onPress={cancelar} estilo={{ flex: 1 }} />
          <Botao
            texto={salvando ? 'Salvando…' : 'Salvar equipamento'}
            icone="save"
            onPress={salvar}
            carregando={salvando}
            estilo={{ flex: 2 }}
          />
        </View>
      ) : null}
    </Tela>
  );
}
