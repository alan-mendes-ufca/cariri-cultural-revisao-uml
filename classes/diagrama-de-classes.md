# CLS01 · Diagrama de classes do TP1 (v1)

**ID:** CLS01 · **Autor:** Alan · **Revisor:** Gabriel

> **Status da issue #10 — aguardando revisão**
>
> - [x] Realizar a call com toda a equipe e registrar data, participantes e decisões na issue #10.
> - [x] Decidir os quatro pontos em aberto (Evento, Sessão, Usuário e Imagem, nomes).
> - [x] Gerar o arquivo `.puml` em `docs/03-classes/` e a imagem PNG a partir deste diagrama.
> - [x] Acrescentar os métodos principais, base para os diagramas de sequência.
> - [x] Registrar o comentário da call (15/11, equipe completa) na issue #10.
> - [ ] Gabriel revisar notação UML, clareza, adequação e consistência; Cícero e Neto também lerem.

> **Apoio de IA:** este protótipo foi rascunhado com apoio do Claude a partir das especificações e regras de negócio publicadas nesta wiki. Ele só vale como artefato da equipe depois da call e da revisão.

## Objetivo e recorte

O diagrama apresenta as classes do domínio necessárias para os 14 casos de uso do TP1: os locais do catálogo (equipamentos culturais, estabelecimentos gastronômicos e eventos), os conteúdos administrativos ligados a eles (atrações e ofertas), os perfis administrativos e o registro de auditoria. Reservas, avaliações, sinalizações comunitárias, roteiros e pagamentos ficam fora do recorte e não aparecem no diagrama.

A especificação do TP1 não exige métodos no diagrama de classes, mas os diagramas de sequência precisam deles. Por isso o diagrama traz um conjunto amplo de métodos candidatos; a equipe escolhe os principais para os diagramas de sequência (ver [Métodos](#métodos)).

Os nomes seguem a sugestão da issue #10: CamelCase e sem acento, para que o código e os diagramas de sequência usem os mesmos nomes. Classes abstratas levam o prefixo `Abc` (`AbcLocal`, `AbcAdministrador`) e aparecem com o nome em itálico, como a UML permite. Enumerações levam o prefixo `Enum` (`EnumEstadoPublicacao`, `EnumTipoAcao`, `EnumFormatoAtendimento`), convenção da issue #10 para que o nome seja igual ao do código; como o prefixo não substitui a notação, elas também levam a palavra-chave `«enumeration»` exigida pela norma UML.

## Arquivos do diagrama

- Fonte PlantUML: [`docs/03-classes/diagrama-de-classes-v1.puml`](../docs/03-classes/diagrama-de-classes-v1.puml)
- Imagem gerada a partir da fonte: [`docs/03-classes/diagrama-de-classes-v1.png`](../docs/03-classes/diagrama-de-classes-v1.png)

O arquivo `.puml` é a fonte oficial. Ao alterar o diagrama, edite o `.puml`, copie o mesmo conteúdo para o bloco abaixo e gere o PNG de novo, para que os três fiquem iguais. O diagrama passa de 4096 px de largura, o limite padrão do PlantUML para PNG; gere com `PLANTUML_LIMIT_SIZE=16384 plantuml -tpng docs/03-classes/diagrama-de-classes-v1.puml`, senão a metade direita sai cortada.

## Diagrama editável

```plantuml
@startuml
title CLS01 · Cariri Cultural — Diagrama de classes do domínio (v1) · Autor: Alan · Revisor: Gabriel
skinparam classAttributeIconSize 0
skinparam shadowing false
skinparam packageStyle rectangle
hide empty members
hide circle
skinparam dpi 150
skinparam nodesep 40
skinparam ranksep 50
skinparam linetype ortho
skinparam class {
  BackgroundColor #FFFFFF
  BorderColor #333333
}
skinparam package {
  BorderColor #555555
  FontStyle bold
}

package "Catálogo" #E3F2FD {
  abstract class AbcLocal {
    - id: Long
    - nome: String
    - descricao: String
    - cidade: String
    - endereco: String
    - palavrasChave: String [*]
    - contato: String
    - cnpj: String [0..1]
    - acessibilidade: String
    - adequacaoInfantil: String
    - informacoesSeguranca: String
    - regrasDoLocal: String
    - fonteDados: String
    - dataUltimaVerificacao: Date
    - estado: EnumEstadoPublicacao
    --
    + {static} findOneById(id: Long): AbcLocal
    + {static} findOnePublishedById(id: Long): AbcLocal
    + {static} findAllByTermo(termo: String): AbcLocal [*]
    + {static} findAllByCategorias(categorias: Categoria [*]): AbcLocal [*]
    + {static} validateSearchParams(termo: String [0..1], categorias: Categoria [*]): void
    + getMissingData(): String [*]
    + updateVisibility(): EnumEstadoPublicacao
    + publish(): EnumEstadoPublicacao
    + isOpenAt(dataHora: DateTime): Boolean
    + findAllEventosAgenda(): Evento [*]
  }

  class EquipamentoCultural {
    - tipo: String
    - valorEntrada: Decimal [0..1]
    - servicosDisponiveis: String
    --
    + {static} create(dados: Map): EquipamentoCultural
    + {static} update(id: Long, dados: Map): EquipamentoCultural
    + {static} validateUniqueNome(nome: String, cidade: String): void
    + findAllAtracoes(): Atracao [*]
  }

  class EstabelecimentoGastronomico {
    - cardapio: String
    - faixaPrecos: String
    - couvertArtistico: Decimal [0..1]
    - formatoAtendimento: EnumFormatoAtendimento
    --
    + {static} create(dados: Map): EstabelecimentoGastronomico
    + {static} validateUniqueCnpj(cnpj: String): void
    + findAllOfertasVigentes(data: Date): Oferta [*]
  }

  class Evento {
    - inicio: DateTime
    - fim: DateTime
    - programacaoMusical: String [0..1]
    --
    + {static} create(dados: Map): Evento
    + {static} validatePeriodo(inicio: DateTime, fim: DateTime): void
    + {static} validateSede(localSedeId: Long): AbcLocal
    + {static} findAllByPeriodo(inicio: Date, fim: Date): Evento [*]
    + {static} findAllByLocalId(localId: Long): Evento [*]
    + {static} findAllPublishedByLocalId(localId: Long): Evento [*]
    + {static} expireFinished(dataReferencia: DateTime): Integer
    + isFinished(dataReferencia: DateTime): Boolean
    + getSede(): AbcLocal [0..1]
  }

  class Categoria {
    - nome: String
    - aprovada: Boolean
    --
    + {static} findAllApproved(): Categoria [*]
    + {static} validateApproved(nomes: String [*]): Categoria [*]
  }

  class HorarioFuncionamento {
    - diaSemana: Integer [0..1]
    - data: Date [0..1]
    - abertura: Time
    - fechamento: Time
    - excepcional: Boolean
    --
    + covers(dataHora: DateTime): Boolean
  }

  class Imagem {
    - url: String
    - legenda: String
    - dataRegistro: Date
    - fotoReal: Boolean
    --
    + {static} create(dados: Map): Imagem
    + {static} countRealPhotosByLocalId(localId: Long): Integer
  }

}

package "Conteúdo administrativo" #E8F5E9 {
  class Atracao {
    - id: Long
    - titulo: String
    - descricao: String
    - horariosVisitacao: String
    - localizacao: String
    - valorIngresso: Decimal [0..1]
    - acessibilidade: String
    - adequacaoInfantil: String
    - segurancaEntorno: String
    - contato: String
    - estado: EnumEstadoPublicacao
    --
    + {static} create(equipamentoId: Long, dados: Map): Atracao
    + {static} findOneById(id: Long): Atracao
    + {static} update(id: Long, dados: Map): Atracao
    + {static} inactivateById(id: Long): Atracao
    + getMissingData(): String [*]
    + updateVisibility(): EnumEstadoPublicacao
  }

  class Oferta {
    - id: Long
    - titulo: String
    - descricao: String
    - responsavel: String
    - inicioValidade: Date
    - fimValidade: Date
    - estado: EnumEstadoPublicacao
    --
    + {static} create(estabelecimentoId: Long, dados: Map): Oferta
    + {static} findOneById(id: Long): Oferta
    + {static} update(id: Long, dados: Map): Oferta
    + {static} inactivateById(id: Long): Oferta
    + {static} expireOverdue(dataReferencia: Date): Integer
    + isValidAt(data: Date): Boolean
    + getMissingData(): String [*]
    + updateVisibility(): EnumEstadoPublicacao
  }
}

package "Acesso e auditoria" #FFF3E0 {
  abstract class AbcAdministrador {
    - id: Long
    - nome: String
    - email: String
    - senhaHash: String
    - ativo: Boolean
    --
    + {static} findOneById(id: Long): AbcAdministrador
    + {static} findOneByEmail(email: String): AbcAdministrador
    + {static} getAuthenticated(email: String, senha: String): AbcAdministrador
    - {static} hashPassword(senha: String): String
    - {static} comparePassword(senhaInformada: String, senhaHash: String): Boolean
    + {abstract} can(acao: String, recurso: Object [0..1]): Boolean
  }

  class AdministradorPlataforma {
    + can(acao: String, recurso: Object [0..1]): Boolean
  }

  class AdministradorEquipamento {
    + can(acao: String, recurso: Object [0..1]): Boolean
    + findAllEquipamentos(): EquipamentoCultural [*]
  }

  class AdministradorEstabelecimento {
    + can(acao: String, recurso: Object [0..1]): Boolean
    + findAllEstabelecimentos(): EstabelecimentoGastronomico [*]
  }

  class Sessao {
    - token: String
    - inicio: DateTime
    - expiraEm: DateTime
    --
    + {static} create(administradorId: Long): Sessao
    + {static} findOneValidByToken(token: String): Sessao
    + {static} renew(sessaoId: Long): Sessao
    + {static} expireById(sessaoId: Long): Sessao
  }

  class RegistroAuditoria {
    - id: Long
    - dataHora: DateTime
    - tipoAcao: EnumTipoAcao
    - recursoAfetado: String
    - idRecurso: Long
    - conteudoAnterior: String [0..1]
    --
    + {static} create(administradorId: Long, tipoAcao: EnumTipoAcao, recursoAfetado: String, idRecurso: Long, conteudoAnterior: String [0..1]): RegistroAuditoria
    + {static} findAllByRecurso(recursoAfetado: String, idRecurso: Long): RegistroAuditoria [*]
  }
}

enum EnumEstadoPublicacao <<enumeration>> #EEEEEE {
  PENDENTE
  PUBLICADO
  INATIVO
  ARQUIVADO
}

enum EnumTipoAcao <<enumeration>> #EEEEEE {
  CRIACAO
  EDICAO
  REMOCAO
  ASSOCIACAO
}

enum EnumFormatoAtendimento <<enumeration>> #EEEEEE {
  MESA_COM_GARCOM
  SELF_SERVICE
  RODIZIO
  BALCAO
  FILA
  OUTRO
}

AbcLocal <|-- EquipamentoCultural
AbcLocal <|-- EstabelecimentoGastronomico
AbcLocal <|-- Evento

AbcLocal "0..*" --> "1..*" Categoria : classificado em
AbcLocal "1" *-- "0..*" HorarioFuncionamento : funciona em
AbcLocal "0..1" *-- "0..*" Imagem : exibe
Atracao "0..1" *-- "0..*" Imagem : exibe
note "{xor}\nCada Imagem pertence a exatamente um todo:\num AbcLocal ou uma Atracao, nunca aos dois\ne nunca a nenhum." as NotaXorImagem
NotaXorImagem .. Imagem
AbcLocal "0..1" o-- "0..*" Evento : sedia
note on link
  {a sede não é um Evento}
end note
Atracao "0..1" -- "0..*" Evento : programação

EquipamentoCultural "1" *-- "0..*" Atracao : oferece
EstabelecimentoGastronomico "1" *-- "0..*" Oferta : divulga

AbcAdministrador <|-- AdministradorPlataforma
AbcAdministrador <|-- AdministradorEquipamento
AbcAdministrador <|-- AdministradorEstabelecimento

AdministradorEquipamento "0..1" -- "0..*" EquipamentoCultural : administra >
AdministradorEstabelecimento "0..1" -- "0..*" EstabelecimentoGastronomico : administra >
AbcAdministrador "1" -- "0..*" Sessao : inicia >
AbcAdministrador "1" -- "0..*" RegistroAuditoria : responsável por >

@enduml
```

## Decisões de modelagem propostas

- **Local abstrato:** `EquipamentoCultural`, `EstabelecimentoGastronomico` e `Evento` compartilham os dados que a busca, os filtros e o perfil do local usam (UC-004, UC-005, UC-006). Por isso esses dados ficam em `AbcLocal`, e cada subclasse guarda só os dados do seu tipo (RN-011, RN-012, RN-068). Como `AbcLocal` não é instanciável, todo local cadastrado precisa ser de uma das três especializações.
- **Evento como especialização de local:** uma festa, um encontro ou outra programação pontual não se enquadra em equipamento cultural nem em estabelecimento gastronômico. `Evento` herda nome, descrição, endereço, estado, horários e imagens de `AbcLocal` e guarda só `inicio`, `fim` e `programacaoMusical`. Um evento pode ser sediado por outro local (associação `sedia`, opcional) ou acontecer por conta própria, como numa praça. Como `Evento` também é um `AbcLocal`, a associação sozinha permitiria um evento sediar outro; a nota `{a sede não é um Evento}` fecha essa possibilidade, e o código a garante em `Evento.validateSede` (E3 de UC-090) e, no banco, em dois gatilhos sobre a tabela `locais`, que recusam inclusive gravações feitas fora da API. O ciclo de vida do evento está no ST04: nasce `PUBLICADO` ou `PENDENTE` (dados mínimos, sede publicada), é cancelado (`INATIVO`) ou arquivado ao fim do período (`ARQUIVADO`, RN-084). A agenda de cada local (UC-009) vem de `findAllEventosAgenda`, que lista só os eventos publicados que ele sedia.
- **Composição para conteúdos administrativos:** uma `Atracao` só existe vinculada a um equipamento, e uma `Oferta` só existe vinculada a um estabelecimento (RN-071). `Imagem` é parte de duas composições (`AbcLocal` e `Atracao`), ligadas pela restrição `{xor}`: cada imagem pertence a exatamente um dos dois todos. Sem ela, as duas multiplicidades `0..1` admitiriam uma imagem com dois donos (ciclo de vida e contagem da RN-014 ambíguos) ou sem nenhum. No banco, a mesma regra é o `CHECK` da tabela `imagens`. A remoção é lógica: o `estado` passa a `INATIVO` e o histórico fica em `RegistroAuditoria` (RN-074, RN-075).
- **Estado de publicação:** `AbcLocal`, `Atracao` e `Oferta` usam a mesma enumeração `EnumEstadoPublicacao`; `Evento` a herda de `AbcLocal`. Cadastros com dados mínimos pendentes ficam `PENDENTE` (A1 de UC-034, UC-039, UC-043 e UC-044). Ofertas vencidas ficam `ARQUIVADO` (RN-073, ST02). A RN-073 admite arquivar ou inativar; a equipe reservou `INATIVO` para a remoção feita pelo administrador (UC-046), para que o estado diga se a oferta saiu por vencimento ou por decisão de alguém.
- **Perfis administrativos:** `AbcAdministrador` tem três especializações, uma por ator do diagrama de casos de uso. O vínculo com o local (RN-066, RN-067) é a associação `administra`, com a mesma multiplicidade para os dois perfis: cada local tem no máximo um administrador (`0..1`), e cada administrador administra zero ou mais locais do seu tipo (`0..*`). O lado do administrador é `0..1` porque o local é cadastrado pelo administrador da plataforma (UC-034, UC-043) e nasce sem vínculo; o lado do local é `0..*` porque a conta pode existir antes de ser vinculada. Sem vínculo, a conta entra só com as permissões que não dependem de vínculo e é informada da limitação (A1 de UC-038); as ações de gestão continuam bloqueadas (RN-067). **Limitação assumida:** nenhum dos 14 casos de uso do recorte cria esse vínculo; no protótipo ele vem dos dados iniciais (seed). O administrador da plataforma gerencia qualquer local e por isso não tem essa associação.
- **Auditoria:** `RegistroAuditoria` guarda responsável, data e hora, tipo de ação e recurso afetado (RN-076). `conteudoAnterior` guarda o histórico exigido pela RN-075.
- **Horários:** `HorarioFuncionamento` separa horário regular e excepcional (feriados), para atender à RN-021 e ao A1 de UC-006.
- **Proveniência:** `fonteDados` e `dataUltimaVerificacao` ficam em `AbcLocal` e atendem à RN-081 sem trazer o UC-071 de volta como caso de uso.
- **Taxonomia controlada:** `Categoria` é classe, e não texto livre, porque os filtros só aceitam valores aprovados (RN-004 e E1 de UC-005). O público a que o local se adequa (família, crianças etc.) é tratado como categoria, e não como classe própria. Por isso a associação `classificado em` é `1..*` do lado de `Categoria`: um museu infantil é classificado ao mesmo tempo como "Museu" e "Família", e o filtro do UC-005 (`findAllByCategorias`) recebe várias categorias.

## Métodos

Os métodos seguem o padrão de declaração usado no projeto de referência do Alan ([nextlab.tec.br](https://github.com/alan-mendes-ufca/nextlab.tec.br), pasta `models/`): verbos curtos em inglês, iguais aos do código, e parâmetros com os nomes dos atributos do domínio.

| Padrão | Uso | Exemplos |
|--------|-----|----------|
| `create(dados)` | Cadastro (operação da classe, `{static}`) | `EquipamentoCultural.create`, `Atracao.create`, `Oferta.create` |
| `update(id, dados)` | Edição | `EquipamentoCultural.update`, `Atracao.update`, `Oferta.update` |
| `findOneBy…` / `findAllBy…` | Consultas | `AbcLocal.findAllByTermo`, `Evento.findAllByPeriodo`, `Sessao.findOneValidByToken` |
| `validate…` | Validações que lançam erro de validação | `AbcLocal.validateSearchParams`, `Categoria.validateApproved`, `EstabelecimentoGastronomico.validateUniqueCnpj` |
| `updateVisibility()` | Recalcula o estado (`PUBLICADO` ou `PENDENTE`) depois de cadastrar, editar ou quando o local ou equipamento de que o objeto depende muda. Mesmo nome em `AbcLocal`, `Atracao` e `Oferta`; não altera `INATIVO` nem `ARQUIVADO` | `AbcLocal.updateVisibility`, `Atracao.updateVisibility`, `Oferta.updateVisibility` |
| `publish()` | Evento "publicar" das máquinas de estados ST03 e ST04, disparado pelo administrador: recusa a transição inválida (inativo ou encerrado) e depois chama `updateVisibility()` | `AbcLocal.publish`, redefinido em `Evento` |
| `inactivateById` / `expire…` | Remoção lógica e expiração | `Atracao.inactivateById`, `Oferta.expireOverdue`, `Sessao.expireById` |
| `can(acao, recurso)` | Autorização por perfil | Abstrato em `AbcAdministrador`, redefinido em cada especialização (RN-066, RN-067) |
| `getAuthenticated(email, senha)` | Autenticação; usa `hashPassword` e `comparePassword`, privados | `AbcAdministrador.getAuthenticated` |

Métodos sublinhados (`{static}`) agem sobre a classe, como cadastro e consultas. Os demais agem sobre um objeto já carregado, como `isOpenAt`, `getMissingData` e `updateVisibility`.

### Candidatos para os diagramas de sequência

| Diagrama | Caso de uso | Métodos envolvidos |
|----------|-------------|--------------------|
| SEQ01 | UC-004 Pesquisar | `AbcLocal.validateSearchParams`, `AbcLocal.findAllByTermo` |
| SEQ02 | UC-005 Filtrar | `Categoria.validateApproved`, `AbcLocal.findAllByCategorias` |
| SEQ03 | UC-038 Autenticar | `AbcAdministrador.getAuthenticated`, `Sessao.create`, `Sessao.findOneValidByToken` |
| SEQ04 | UC-045 Editar oferta | `Sessao.findOneValidByToken`, `AbcAdministrador.can`, `Oferta.findOneById`, `Oferta.update`, `Oferta.updateVisibility`, `RegistroAuditoria.create` |
| SEQ05 | UC-039 Cadastrar atração | `AbcAdministrador.can`, `Atracao.create`, `Atracao.getMissingData`, `Atracao.updateVisibility`, `RegistroAuditoria.create` |
| SEQ06 | UC-044 Cadastrar oferta | `AbcAdministrador.can`, `Oferta.create`, `Oferta.getMissingData`, `Oferta.updateVisibility`, `RegistroAuditoria.create` |
| SEQ07 | UC-034 Cadastrar equipamento | `AbcAdministrador.can`, `EquipamentoCultural.validateUniqueNome`, `EquipamentoCultural.create`, `AbcLocal.updateVisibility`, `RegistroAuditoria.create` |
| SEQ08 | UC-006 Consultar perfil | `AbcLocal.findOnePublishedById`, `AbcLocal.isOpenAt`, `HorarioFuncionamento.covers` |
| — | UC-090 Cadastrar evento | `AbcAdministrador.can`, `Evento.validatePeriodo`, `Evento.validateSede`, `Evento.create`, `AbcLocal.updateVisibility`, `RegistroAuditoria.create` |

## Pontos decididos na call

| \# | Pergunta da issue #10 | Proposta deste protótipo |
|----|-----------------------|--------------------------|
| 1 | Existe a classe `Evento`? | **Sim, como especialização de `AbcLocal`.** UC-004 pesquisa eventos e UC-009 lista a programação com data, horário e programação musical. Atenção: nenhum dos 14 casos de uso cadastra eventos. A equipe precisa decidir se o evento entra como parte da atração ("programação associada", RN-012) ou se a origem dos eventos fica registrada como limitação. **Decisão posterior:** o cadastro foi especificado em um caso de uso próprio, o [UC-090](../casos-de-uso/UC-090), fora dos 14 priorizados, com ciclo de vida no ST04. |
| 2 | `Sessao` vira classe? | **Sim.** UC-038 inicia uma sessão com escopo de acesso, e o SEQ03 (issue #20) vai precisar de um objeto para representá-la. |
| 3 | `Usuario` e `Imagem` ficam? | **Usuario sai:** o visitante não se autentica (RN-022), então só os administradores têm conta; os dados de login ficam em `AbcAdministrador`. **Imagem fica:** UC-006 exibe fotos e a RN-014 exige pelo menos três para publicar. Falta alguém assumir `Imagem` nas issues de implementação (#29 a #32). |
| 4 | Nomes | CamelCase sem acento, iguais aos do código: `Atracao`, `EquipamentoCultural`, `EstabelecimentoGastronomico`, `RegistroAuditoria`. |

## Rastreabilidade com os casos de uso

| Classe | Casos de uso | Regras de negócio |
|--------|--------------|-------------------|
| `AbcLocal`, `Categoria` | UC-004, UC-005, UC-006 | RN-003, RN-004, RN-005, RN-068 |
| `HorarioFuncionamento`, `Imagem` | UC-006 | RN-014, RN-016, RN-021 |
| `EquipamentoCultural` | UC-034, UC-035 | RN-068, RN-095 |
| `EstabelecimentoGastronomico` | UC-043 | RN-011, RN-028, RN-095 |
| `Atracao` | UC-039, UC-040, UC-041 | RN-012, RN-066, RN-071, RN-072, RN-074 |
| `Oferta` | UC-044, UC-045, UC-046 | RN-069, RN-071, RN-072, RN-073 |
| `Evento` | UC-004, UC-009, UC-090 | RN-066, RN-068, RN-071, RN-072, RN-076, RN-084 |
| `AbcAdministrador` e especializações, `Sessao` | UC-038 e todos os casos administrativos | RN-023, RN-066, RN-067 |
| `RegistroAuditoria` | Todos os casos administrativos | RN-075, RN-076 |

## Registro da revisão em equipe

Após a call, registrar na issue #10 a data, os participantes e as decisões tomadas sobre os quatro pontos acima. O diagrama deve então ser revisado por **Gabriel** segundo os critérios de notação UML, clareza, adequação ao problema e consistência com os demais artefatos, com leitura de Cícero e Neto.