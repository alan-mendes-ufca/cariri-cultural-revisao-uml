```text
@startuml
title ST04 — Máquina de estados do Evento
caption Autor: Alan | Revisor: — | Estados de EnumEstadoPublicacao (CLS01)

skinparam shadowing false
skinparam state {
  BackgroundColor #F8FAFC
  BorderColor #334155
  StartColor #0F172A
  EndColor #0F172A
}

state "Decisão inicial" as cadastro <<choice>>
state PENDENTE : fora da agenda pública;\ninforma o que falta para publicar
state PUBLICADO : na agenda da sede (UC-009)\ne na busca até o fim do período
state INATIVO : cancelado pelo administrador;\nhistórico preservado (RN-075)
state ARQUIVADO : período encerrado;\nfora da agenda (RN-084)

[*] --> cadastro : create(dados) [período e sede válidos]\n(UC-090)
cadastro --> PUBLICADO : [dados mínimos completos e\nsede publicada ou sem sede] /\nRegistroAuditoria.create(CRIACAO)
cadastro --> PENDENTE : [faltam dados mínimos ou\nsede não publicada] /\nRegistroAuditoria.create(CRIACAO)\n(A1 do UC-090)

PUBLICADO --> PENDENTE : sede deixa de estar publicada /\nupdateVisibility() (RN-071, RN-072)
PENDENTE --> PUBLICADO : sede volta a ser publicada /\nupdateVisibility() [dados mínimos completos]

PUBLICADO --> INATIVO : inactivate() / auditoria EDICAO\n(cancelar evento)
PENDENTE --> INATIVO : inactivate() / auditoria EDICAO\n(cancelar evento)
INATIVO --> PENDENTE : reactivate() / auditoria EDICAO
PENDENTE --> PUBLICADO : publish() [dados mínimos completos\ne sede publicada] / auditoria EDICAO

PUBLICADO --> ARQUIVADO : expireFinished(agora) [fim < agora]\n(RN-084)
PENDENTE --> ARQUIVADO : expireFinished(agora) [fim < agora]\n(RN-084)

ARQUIVADO --> [*]

ARQUIVADO -[#B91C1C,dashed]-> PUBLICADO : publish() / BLOQUEAR\n<<transição inválida>>
INATIVO -[#B91C1C,dashed]-> PUBLICADO : publish() / BLOQUEAR\n<<transição inválida>> (reativar antes)

note bottom of ARQUIVADO
  O SQLite não tem gatilho por tempo. A expiração
  roda antes de cada leitura do catálogo
  (middleware controller.expireEventos), então
  nenhum evento encerrado chega ao visitante.
end note
@enduml
```
