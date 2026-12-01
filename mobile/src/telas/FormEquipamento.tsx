// UC-034 / SEQ07: cadastrar equipamento cultural (administrador da plataforma),
// no visual de "Novo Estabelecimento" do protótipo de IHC: categorias em grade
// de cartões com ícone e campos preenchidos.
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api, ApiError, Categoria, PerfilLocal } from '../api';
import { Aviso, Botao, Campo, Cartao, Icone, MensagemErro, Tela } from '../componentes';
import { useApp } from '../navegacao';
import { espaco, raio, tipo, useTema } from '../tema';
import { hojeIso, iconeCategoria } from '../visual';

export default function FormEquipamento() {
  const { sessao, voltar, trocarAba, podeVoltar } = useApp();
  // Aberto pela aba "Novo", a pilha só tem este formulário: cancelar volta ao painel.
  const cancelar = () => (podeVoltar ? voltar() : trocarAba({ nome: 'painel' }));
  const { cores } = useTema();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [dados, setDados] = useState({
    nome: '',
    cidade: '',
    categoriaId: 0,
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
  const [salvo, setSalvo] = useState<PerfilLocal | null>(null);

  useEffect(() => {
    api.categorias().then(setCategorias).catch(setErro);
  }, []);

  const alterar = (campo: keyof typeof dados) => (valor: string) => setDados((d) => ({ ...d, [campo]: valor }));
  const camposComErro = erro instanceof ApiError ? erro.corpo.campos ?? [] : [];

  async function salvar() {
    setErro(null);
    try {
      const horarios =
        dados.abertura && dados.fechamento
          ? [1, 2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, abertura: dados.abertura, fechamento: dados.fechamento }))
          : [];
      setSalvo(
        await api.criarEquipamento(sessao!.token, {
          nome: dados.nome,
          cidade: dados.cidade,
          categoriaId: dados.categoriaId || undefined,
          tipo: dados.tipo,
          descricao: dados.descricao,
          endereco: dados.endereco,
          palavrasChave: dados.palavrasChave,
          contato: dados.contato,
          fonteDados: dados.fonteDados,
          dataUltimaVerificacao: hojeIso(),
          horarios,
          imagens: dados.fotos.split('\n').map((u) => u.trim()).filter(Boolean),
        }),
      );
    } catch (e) {
      setErro(e);
    }
  }

  if (salvo) {
    return (
      <Tela
        titulo={salvo.estado === 'PUBLICADO' ? 'Equipamento publicado' : 'Equipamento salvo como pendente'}
        subtitulo={`“${salvo.nome}” foi cadastrado e a operação ficou na auditoria.`}
      >
        {salvo.estado === 'PENDENTE' && <Aviso texto={`Fora da busca até completar: ${salvo.pendencias?.join(', ')}.`} />}
        <Botao texto="Ir para o painel" icone="dashboard" onPress={() => trocarAba({ nome: 'painel' })} />
      </Tela>
    );
  }

  return (
    <Tela titulo="Novo Equipamento Cultural" subtitulo="Preencha os dados básicos do espaço cultural.">
      <Cartao estilo={{ gap: espaco.stack }}>
        <Campo rotulo="Nome do equipamento *" icone="apartment" placeholder="Ex.: Centro Cultural Araripe" value={dados.nome} onChangeText={alterar('nome')} erro={camposComErro.includes('nome')} />
        <Campo rotulo="Cidade *" icone="location-city" value={dados.cidade} onChangeText={alterar('cidade')} erro={camposComErro.includes('cidade')} />

        <Text style={[tipo.labelMd, { color: cores.onSurface }]}>Categoria *</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm }}>
          {categorias.map((c) => {
            const ativa = dados.categoriaId === c.id;
            return (
              <Pressable
                key={c.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: ativa }}
                onPress={() => setDados((d) => ({ ...d, categoriaId: c.id }))}
                style={{
                  flexBasis: '47%',
                  flexGrow: 1,
                  alignItems: 'center',
                  gap: 6,
                  paddingVertical: espaco.stack,
                  borderRadius: raio.xl,
                  borderWidth: ativa || camposComErro.includes('categoria') ? 1.5 : 1,
                  borderColor: ativa ? cores.primaryContainer : camposComErro.includes('categoria') ? cores.error : cores.surfaceContainerHigh,
                  backgroundColor: ativa ? cores.secondaryFixed : cores.surfaceContainerLow,
                }}
              >
                <Icone nome={iconeCategoria(c.nome)} cor={ativa ? cores.primary : cores.onSurface} />
                <Text style={[tipo.labelMd, { color: ativa ? cores.primary : cores.onSurface }]}>{c.nome}</Text>
              </Pressable>
            );
          })}
        </View>

        <Campo rotulo="Tipo de equipamento" placeholder="Museu, teatro, biblioteca…" value={dados.tipo} onChangeText={alterar('tipo')} />
        <Campo rotulo="Breve descrição" placeholder="Descreva brevemente o que torna o espaço especial..." value={dados.descricao} onChangeText={alterar('descricao')} multiline />
        <Campo rotulo="Endereço" icone="place" value={dados.endereco} onChangeText={alterar('endereco')} />
        <Campo rotulo="Palavras-chave (separadas por vírgula)" icone="sell" value={dados.palavrasChave} onChangeText={alterar('palavrasChave')} />
        <Campo rotulo="Contato" icone="call" value={dados.contato} onChangeText={alterar('contato')} />
        <Campo rotulo="Fonte dos dados" icone="fact-check" value={dados.fonteDados} onChangeText={alterar('fonteDados')} />
        <View style={{ flexDirection: 'row', gap: espaco.sm }}>
          <View style={{ flex: 1 }}>
            <Campo rotulo="Abre (seg–sáb)" icone="schedule" value={dados.abertura} onChangeText={alterar('abertura')} />
          </View>
          <View style={{ flex: 1 }}>
            <Campo rotulo="Fecha" icone="schedule" value={dados.fechamento} onChangeText={alterar('fechamento')} />
          </View>
        </View>
        <Campo
          rotulo="URLs das fotos reais (uma por linha, mínimo 3)"
          value={dados.fotos}
          onChangeText={alterar('fotos')}
          multiline
          autoCapitalize="none"
        />
      </Cartao>
      <MensagemErro erro={erro} />
      <Botao texto="Salvar equipamento" icone="save" onPress={salvar} />
      <Botao texto="Cancelar" tipo="contorno" onPress={cancelar} />
    </Tela>
  );
}
