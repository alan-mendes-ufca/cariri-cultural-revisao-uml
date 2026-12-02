```text
@startuml
title ST02 — Máquina de estados da Oferta
caption Autor: Alan | Revisor: Gabriel | Estados de EnumEstadoPublicacao (CLS01)

skinparam shadowing false
skinparam state {
  BackgroundColor #F8FAFC
  BorderColor #334155
  StartColor #0F172A
  EndColor #0F172A
}

state "Decisão inicial" as cadastro <<choice>>
state PENDENTE : fora da exibição pública;\ninforma o que falta para publicar
state PUBLICADO : visível ao público\nenquanto vigente
state INATIVO : removida pelo administrador;\nhistórico preservado (RN-075)
state ARQUIVADO : período de validade encerrado;\nhistórico preservado (RN-073)

[*] --> cadastro : create(estabelecimentoId, dados)\n(UC-044)
cadastro --> PUBLICADO : [dados mínimos completos e\nestabelecimento ativo] /\nRegistroAuditoria.create(CRIACAO)
cadastro --> PENDENTE : [faltam dados mínimos ou\nestabelecimento inativo] /\nRegistroAuditoria.create(CRIACAO)\n(A1, RN-069, RN-072)

PENDENTE --> PUBLICADO : update(id, dados) [dados mínimos completos\ne estabelecimento ativo] / auditoria EDICAO\n(UC-045)
PENDENTE --> PENDENTE : update(id, dados) [ainda incompleta] /\natualizar pendências
PUBLICADO --> PENDENTE : update(id, dados) [deixa de atender RN-069]\n/ ocultar e auditoria EDICAO
PUBLICADO --> PENDENTE : estabelecimento inativado /\nupdateVisibility() (RN-071, RN-072)

PUBLICADO --> INATIVO : inactivateById(id) /\nauditoria REMOCAO (UC-046)
PENDENTE --> INATIVO : inactivateById(id) /\nauditoria REMOCAO (UC-046)

PUBLICADO --> ARQUIVADO : expireOverdue(data) [fimValidade < data]\n(RN-073)
PENDENTE --> ARQUIVADO : expireOverdue(data) [fimValidade < data]\n(RN-073)

INATIVO --> [*]
ARQUIVADO --> [*]

ARQUIVADO -[#B91C1C,dashed]-> PUBLICADO : update(id, dados) / BLOQUEAR\n<<transição inválida>>
INATIVO -[#B91C1C,dashed]-> INATIVO : inactivateById(id) / BLOQUEAR\n<<transição inválida>> (E2 do UC-046)

note bottom of ARQUIVADO
  Uma oferta vencida não volta a ser publicada
  pela edição: o administrador cadastra uma
  nova oferta com outro período de validade.
end note
@enduml
```
