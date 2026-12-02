~~~text
@startuml
title SEQ04 — Editar oferta (UC-045)
caption Autor: Neto | Revisor: Alan | Operações alinhadas ao diagrama de classes v1

skinparam shadowing false
skinparam sequence {
  ParticipantBackgroundColor #F8FAFC
  ParticipantBorderColor #334155
  LifeLineBorderColor #64748B
  ArrowColor #334155
  GroupBorderColor #64748B
  GroupBackgroundColor #F8FAFC
}

actor "Administrador do estabelecimento" as admin
participant Sessao as sessao
participant AdministradorEstabelecimento as administrador
participant Oferta as oferta
participant RegistroAuditoria as auditoria

admin -> sessao : findOneValidByToken(token)

alt sessão inválida ou expirada
  sessao --> admin : null
else sessão autorizada
  sessao --> admin : Sessao(administradorId)
  admin -> oferta : findOneById(ofertaId)
  oferta --> admin : Oferta
  admin -> administrador : can(EDITAR_OFERTA, oferta)

  alt oferta fora do escopo (E1 / RN-066)
    administrador --> admin : false
  else oferta autorizada
    administrador --> admin : true
    admin -> oferta : update(ofertaId, dados)

    alt dados inválidos ou incompletos (E2)
      oferta --> admin : erro de validação: campos
    else falha ao salvar (E3)
      oferta --> admin : falha de persistência
    else alteração salva
      oferta --> admin : Oferta
      oferta -> oferta : updateVisibility()
      oferta --> admin : EnumEstadoPublicacao

      alt estabelecimento inativo (A1 / RN-071)
        note right of admin
          Estado resultante:
          PENDENTE.
        end note
      else estabelecimento ativo
        note right of admin
          Visibilidade atualizada
          conforme a validade.
        end note
      end

      admin -> auditoria : create(administradorId, EDICAO,\n"Oferta", ofertaId, conteudoAnterior)
      auditoria --> admin : RegistroAuditoria
    end
  end
end

note over administrador, auditoria
  Sessao.findOneValidByToken, can, Oferta.findOneById, Oferta.update,
  Oferta.updateVisibility e RegistroAuditoria.create constam no
  diagrama de classes v1 e na matriz de operações de SEQ04.
end note
@enduml
~~~
