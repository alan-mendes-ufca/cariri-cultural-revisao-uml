```text
@startuml
title SEQ07 — Cadastrar equipamento cultural (UC-034)
caption Autor: Gabriel | Revisor: Cícero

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

actor "Administrador da plataforma" as ator
participant Sessao as sessao
participant AdministradorPlataforma as adm
participant EquipamentoCultural as equipamento
participant RegistroAuditoria as auditoria

ator -> sessao : findOneValidByToken(token)
activate sessao

alt sessão inexistente ou expirada (E1 / RN-023)
  sessao --> ator : null
  deactivate sessao
  ref over ator, sessao : UC-038 Autenticar administrador
else sessão válida
  sessao --> ator : sessao (administradorId)
  deactivate sessao

  ator -> adm : can("create:equipamento", null)
  activate adm
  adm --> ator : autorizado: Boolean
  deactivate adm

  alt perfil sem permissão administrativa (E1 / RN-023)
    adm --> ator : cadastro negado
  else perfil autorizado
    ator -> equipamento : validateUniqueNome(nome, cidade)
    activate equipamento

    alt equipamento já cadastrado (A2 / RN-095)
      equipamento --> ator : ValidationError(cadastro existente)\n[prosseguir no UC-035]
    else cadastro único
      ator -> equipamento : create(dados)
      equipamento -> equipamento : updateVisibility()

      alt dados mínimos completos (RN-068)
        equipamento -> equipamento : estado = PUBLICADO
      else dados mínimos pendentes (A1 / RN-068)
        equipamento -> equipamento : estado = PENDENTE
      end

      equipamento -> auditoria : create(administradorId, CRIACAO,\n"EquipamentoCultural", equipamento.id)
      activate auditoria
      auditoria --> equipamento : registro
      deactivate auditoria

      equipamento --> ator : equipamento (id, estado e pendências)
    end
    deactivate equipamento
  end
end
@enduml
```
