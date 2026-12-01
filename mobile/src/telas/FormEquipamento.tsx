// UC-034 / SEQ07: cadastrar equipamento cultural (administrador da plataforma).
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api, ApiError, Categoria, PerfilLocal } from '../api';
import { Aviso, Botao, Campo, cores, estilos, MensagemErro, Tela } from '../componentes';
import { useApp } from '../navegacao';

export default function FormEquipamento() {
  const { sessao, voltar } = useApp();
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
      const horarios = dados.abertura && dados.fechamento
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
          dataUltimaVerificacao: new Date().toISOString().slice(0, 10),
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
      <Tela titulo={salvo.estado === 'PUBLICADO' ? 'Equipamento publicado' : 'Equipamento salvo como pendente'}>
        <Text style={estilos.texto}>“{salvo.nome}” foi cadastrado e a operação ficou na auditoria.</Text>
        {salvo.estado === 'PENDENTE' && (
          <Aviso texto={`Fora da busca até completar: ${salvo.pendencias?.join(', ')}.`} />
        )}
        <Botao texto="Voltar ao painel" onPress={voltar} />
      </Tela>
    );
  }

  return (
    <Tela titulo="Cadastrar equipamento cultural">
      <Campo rotulo="Nome *" value={dados.nome} onChangeText={alterar('nome')} erro={camposComErro.includes('nome')} />
      <Campo rotulo="Cidade *" value={dados.cidade} onChangeText={alterar('cidade')} erro={camposComErro.includes('cidade')} />
      <Text style={estilos.rotulo}>Categoria *</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {categorias.map((c) => {
          const ativa = dados.categoriaId === c.id;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: ativa }}
              onPress={() => setDados((d) => ({ ...d, categoriaId: c.id }))}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                borderWidth: camposComErro.includes('categoria') ? 2 : 1,
                borderColor: cores.terracota,
                backgroundColor: ativa ? cores.terracota : 'transparent',
              }}
            >
              <Text style={{ color: ativa ? '#FFFDF9' : cores.terracota, fontWeight: '600' }}>{c.nome}</Text>
            </Pressable>
          );
        })}
      </View>
      <Campo rotulo="Tipo de equipamento" placeholder="Museu, teatro, biblioteca…" value={dados.tipo} onChangeText={alterar('tipo')} />
      <Campo rotulo="Descrição" value={dados.descricao} onChangeText={alterar('descricao')} multiline />
      <Campo rotulo="Endereço" value={dados.endereco} onChangeText={alterar('endereco')} />
      <Campo rotulo="Palavras-chave (separadas por vírgula)" value={dados.palavrasChave} onChangeText={alterar('palavrasChave')} />
      <Campo rotulo="Contato" value={dados.contato} onChangeText={alterar('contato')} />
      <Campo rotulo="Fonte dos dados" value={dados.fonteDados} onChangeText={alterar('fonteDados')} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Campo rotulo="Abre (seg–sáb)" value={dados.abertura} onChangeText={alterar('abertura')} />
        </View>
        <View style={{ flex: 1 }}>
          <Campo rotulo="Fecha" value={dados.fechamento} onChangeText={alterar('fechamento')} />
        </View>
      </View>
      <Campo
        rotulo="URLs das fotos reais (uma por linha, mínimo 3 para publicar)"
        value={dados.fotos}
        onChangeText={alterar('fotos')}
        multiline
        autoCapitalize="none"
      />
      <MensagemErro erro={erro} />
      <Botao texto="Salvar" onPress={salvar} />
      <Botao texto="Cancelar" tipo="secundario" onPress={voltar} />
    </Tela>
  );
}
