// UC-039 (cadastrar) e UC-040 (editar) atração.
import { useState } from 'react';
import { api, ApiError, Atracao, PerfilLocal } from '../api';
import { Aviso, Botao, Campo, Cartao, MensagemErro, Tela } from '../componentes';
import { NomeIcone } from '../componentes';
import { useApp } from '../navegacao';
import { espaco } from '../tema';

const CAMPOS: { chave: string; rotulo: string; api: keyof Atracao; multiline?: boolean; icone?: NomeIcone }[] = [
  { chave: 'titulo', rotulo: 'Título *', api: 'titulo' },
  { chave: 'descricao', rotulo: 'Descrição *', api: 'descricao', multiline: true },
  { chave: 'horariosVisitacao', rotulo: 'Horários de visitação', api: 'horarios_visitacao', icone: 'schedule' },
  { chave: 'localizacao', rotulo: 'Localização', api: 'localizacao', icone: 'place' },
  { chave: 'valorIngresso', rotulo: 'Valor do ingresso (R$)', api: 'valor_ingresso', icone: 'payments' },
  { chave: 'acessibilidade', rotulo: 'Acessibilidade', api: 'acessibilidade', icone: 'accessible' },
  { chave: 'adequacaoInfantil', rotulo: 'Adequação infantil', api: 'adequacao_infantil', icone: 'child-care' },
  { chave: 'segurancaEntorno', rotulo: 'Segurança do entorno', api: 'seguranca_entorno', icone: 'verified-user' },
  { chave: 'contato', rotulo: 'Contato', api: 'contato', icone: 'call' },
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
      setSalva(
        atracao
          ? await api.editarAtracao(sessao!.token, atracao.id, dados)
          : await api.criarAtracao(sessao!.token, equipamento.id, dados),
      );
    } catch (e) {
      setErro(e);
    }
  }

  const camposComErro = erro instanceof ApiError ? erro.corpo.campos ?? [] : [];

  if (salva) {
    return (
      <Tela
        titulo={salva.estado === 'PUBLICADO' ? 'Atração publicada' : 'Atração salva como pendente'}
        subtitulo={`“${salva.titulo}” foi salva e a operação ficou registrada na auditoria.`}
      >
        {salva.estado === 'PENDENTE' && (
          // A1 do UC-039: informa o que falta para publicar.
          <Aviso texto={`Fora da exibição pública até completar: ${salva.pendencias?.join(', ')}.`} />
        )}
        <Botao texto="Voltar às atrações" icone="arrow-back" onPress={voltar} />
      </Tela>
    );
  }

  return (
    <Tela eyebrow={equipamento.nome.toUpperCase()} titulo={atracao ? 'Editar atração' : 'Nova atração'}>
      <Cartao estilo={{ gap: espaco.stack }}>
        {CAMPOS.map((c) => (
          <Campo
            key={c.chave}
            rotulo={c.rotulo}
            icone={c.icone}
            value={dados[c.chave]}
            multiline={c.multiline}
            erro={camposComErro.includes(c.chave)}
            keyboardType={c.chave === 'valorIngresso' ? 'decimal-pad' : 'default'}
            onChangeText={(v) => setDados((d) => ({ ...d, [c.chave]: v }))}
          />
        ))}
      </Cartao>
      <MensagemErro erro={erro} />
      <Botao texto="Salvar alterações" icone="save" onPress={salvar} />
      {/* A2: cancelar encerra o fluxo sem salvar */}
      <Botao texto="Cancelar" tipo="contorno" onPress={voltar} />
    </Tela>
  );
}
