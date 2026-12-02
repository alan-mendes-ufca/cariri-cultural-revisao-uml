```text
@startuml
title SEQ08 — Consultar perfil do local (UC-006)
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

actor Visitante as visitante
participant AbcLocal as local
participant HorarioFuncionamento as horario

visitante -> local : findOnePublishedById(localId)
activate local

alt local inexistente ou não publicado (E1 / RN-068)
  local --> visitante : null (perfil indisponível)
else local publicado
  local -> local : isOpenAt(dataHora)
  activate local

  loop horários regulares e excepcionais (A1 / RN-021)
    local -> horario : covers(dataHora)
    activate horario
    horario --> local : cobreDataHora: Boolean
    deactivate horario
  end

  local --> local : aberto: Boolean
  deactivate local

  alt fonte ou data de verificação ausente/desatualizada (E2)
    local --> visitante : perfil(local, aberto,\nalerta de procedência)
  else procedência verificada
    local --> visitante : perfil(local, aberto)
  end
end
deactivate local

note over visitante, local
  O perfil devolvido contém os dados consolidados, fonte,
  data da última verificação e mídias associadas ao local.
  Uma mídia indisponível não impede as demais informações (E3).
end note
@enduml
```
