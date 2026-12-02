```text
@startuml
title SEQ05 — Cadastrar atração (UC-039)
caption Autor: Alan | Revisor: Gabriel | Classes e métodos do CLS01

skinparam shadowing false
skinparam sequence {
  ParticipantBackgroundColor #F8FAFC
  ParticipantBorderColor #334155
  LifeLineBorderColor #64748B
  ArrowColor #334155
  GroupBorderColor #64748B
  GroupBackgroundColor #F8FAFC
}
hide footbox

actor "Administrador de\nequipamento cultural" as ator
participant Sessao as sessao
participant AdministradorEquipamento as adm
participant EquipamentoCultural as equip
participant Atracao as atracao
participant RegistroAuditoria as auditoria

ator -> sessao : findOneValidByToken(token)
activate sessao
sessao --> ator : sessao
deactivate sessao

ref over ator, sessao : UC-038 Autenticar administrador\n(quando não há sessão válida)

ator -> adm : can("create:atracao", equipamento)
activate adm
adm -> adm : getEquipamento()
adm --> ator : autorizado: Boolean
deactivate adm

alt não administra o equipamento (E1 / RN-066)
  ator <-- adm : cadastro negado
else administra o equipamento
  ator -> atracao : create(equipamentoId, dados)
  activate atracao

  alt dados inválidos (E2)
    atracao --> ator : ValidationError(campos a corrigir)
  else dados válidos
    atracao -> equip : findOneById(equipamentoId)
    activate equip
    equip --> atracao : equipamento
    deactivate equip

    atracao -> atracao : getMissingData()
    atracao -> atracao : updateVisibility()

    alt dados mínimos completos e equipamento ativo (RN-068, RN-071)
      atracao -> atracao : estado = PUBLICADO
    else faltam dados ou equipamento inativo (A1 / RN-072)
      atracao -> atracao : estado = PENDENTE
    end

    atracao -> auditoria : create(administradorId, CRIACAO,\n"Atracao", atracao.id)
    activate auditoria
    auditoria --> atracao : registro
    deactivate auditoria

    atracao --> ator : atracao (estado e pendências)
  end
  deactivate atracao
end
@enduml
```
