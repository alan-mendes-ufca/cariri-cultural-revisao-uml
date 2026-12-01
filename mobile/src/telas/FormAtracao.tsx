// UC-039 (cadastrar) e UC-040 (editar) atração.
import { useState } from 'react';
import { Text } from 'react-native';
import { api, ApiError, Atracao, PerfilLocal } from '../api';
import { Aviso, Botao, Campo, estilos, MensagemErro, Tela } from '../componentes';
import { useApp } from '../navegacao';

const CAMPOS: { chave: string; rotulo: string; api: keyof Atracao; multiline?: boolean }[] = [
  { chave: 'titulo', rotulo: 'Título *', api: 'titulo' },
  { chave: 'descricao', rotulo: 'Descrição *', api: 'descricao', multiline: true },
  { chave: 'horariosVisitacao', rotulo: 'Horários de visitação', api: 'horarios_visitacao' },
  { chave: 'localizacao', rotulo: 'Localização', api: 'localizacao' },
  { chave: 'valorIngresso', rotulo: 'Valor do ingresso (R$)', api: 'valor_ingresso' },
  { chave: 'acessibilidade', rotulo: 'Acessibilidade', api: 'acessibilidade' },
  { chave: 'adequacaoInfantil', rotulo: 'Adequação infantil', api: 'adequacao_infantil' },
  { chave: 'segurancaEntorno', rotulo: 'Segurança do entorno', api: 'seguranca_entorno' },
  { chave: 'contato', rotulo: 'Contato', api: 'contato' },
];

export default function FormAtracao({ equipamento, atracao }: { equipamento: PerfilLocal; atracao?: Atracao }) {
  const { sessao, voltar } = useApp();
  const [dados, setDados] = useState<Record<string, string>>(() =>
    Object.fromEntries(CAMPOS.map((c) => [c.chave, atracao?.[c.api] == null ? '' : String(atracao[c.api])])),
  );
  const [erro, setErro] = useState<unknown>(null);
  const [salva, setSalva] = useState<Atracao | null>(null);

  async function salvar() {
    setErro(null);
    try {
      const resultado = atracao
        ? await api.editarAtracao(sessao!.token, atracao.id, dados)
        : await api.criarAtracao(sessao!.token, equipamento.id, dados);
      setSalva(resultado);
    } catch (e) {
      setErro(e);
    }
  }

  const camposComErro = erro instanceof ApiError ? erro.corpo.campos ?? [] : [];

  if (salva) {
    return (
      <Tela titulo={salva.estado === 'PUBLICADO' ? 'Atração publicada' : 'Atração salva como pendente'}>
        <Text style={estilos.texto}>“{salva.titulo}” foi salva e a operação ficou registrada na auditoria.</Text>
        {salva.estado === 'PENDENTE' && (
          // A1 do UC-039: informa o que falta para publicar.
          <Aviso texto={`Fora da exibição pública até completar: ${salva.pendencias?.join(', ')}.`} />
        )}
        <Botao texto="Voltar às atrações" onPress={voltar} />
      </Tela>
    );
  }

  return (
    <Tela titulo={atracao ? 'Editar atração' : 'Cadastrar atração'}>
      <Text style={estilos.texto}>{equipamento.nome}</Text>
      {CAMPOS.map((c) => (
        <Campo
          key={c.chave}
          rotulo={c.rotulo}
          value={dados[c.chave]}
          multiline={c.multiline}
          erro={camposComErro.includes(c.chave)}
          keyboardType={c.chave === 'valorIngresso' ? 'decimal-pad' : 'default'}
          onChangeText={(v) => setDados((d) => ({ ...d, [c.chave]: v }))}
        />
      ))}
      <MensagemErro erro={erro} />
      <Botao texto="Salvar" onPress={salvar} />
      {/* A2: cancelar encerra o fluxo sem salvar */}
      <Botao texto="Cancelar" tipo="secundario" onPress={voltar} />
    </Tela>
  );
}
