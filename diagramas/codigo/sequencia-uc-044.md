```text
@startuml
title SEQ06 — Cadastrar oferta (UC-044)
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

actor "Administrador de\nestabelecimento gastronômico" as ator
participant Sessao as sessao
participant AdministradorEstabelecimento as adm
participant EstabelecimentoGastronomico as estab
participant Oferta as oferta
participant RegistroAuditoria as auditoria

ator -> sessao : findOneValidByToken(token)
activate sessao
sessao --> ator : sessao
deactivate sessao

ref over ator, sessao : UC-038 Autenticar administrador\n(quando não há sessão válida)

ator -> adm : can("create:oferta", estabelecimento)
activate adm
adm -> adm : findAllEstabelecimentos()
adm --> ator : autorizado: Boolean
deactivate adm

alt não administra o estabelecimento (E1 / RN-066)
  ator <-- adm : cadastro negado
else administra o estabelecimento
  ator -> oferta : create(estabelecimentoId, dados)
  activate oferta

  alt fimValidade anterior a inicioValidade (E2)
    oferta --> ator : ValidationError("período de validade")
  else dados válidos
    oferta -> estab : findOneById(estabelecimentoId)
    activate estab
    estab --> oferta : estabelecimento
    deactivate estab

    oferta -> oferta : getMissingData()
    oferta -> oferta : updateVisibility()

    alt dados mínimos completos e estabelecimento ativo (RN-069, RN-071)
      oferta -> oferta : estado = PUBLICADO
    else faltam dados ou estabelecimento inativo (A1 / RN-072)
      oferta -> oferta : estado = PENDENTE
    end

    oferta -> auditoria : create(administradorId, CRIACAO,\n"Oferta", oferta.id)
    activate auditoria
    auditoria --> oferta : registro
    deactivate auditoria

    oferta --> ator : oferta (estado e pendências)
  end
  deactivate oferta
end
@enduml
```
