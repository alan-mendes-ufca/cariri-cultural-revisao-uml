```text
@startuml
title ST03 — Máquina de estados do Equipamento Cultural
caption Autor: Gabriel | Revisor: Cícero

skinparam shadowing false
skinparam state {
  BackgroundColor #F8FAFC
  BorderColor #334155
  StartColor #0F172A
  EndColor #0F172A
}

state "Decisão inicial" as cadastro <<choice>>
state PENDENTE
state PUBLICADO
state INATIVO

[*] --> cadastro : cadastrar(dados)
cadastro --> PUBLICADO : [dados mínimos completos] /\nregistrar criação e publicar (RN-068, RN-076)
cadastro --> PENDENTE : [dados mínimos incompletos] /\nregistrar e informar pendências (RN-068)

PENDENTE --> PUBLICADO : publicar\n[dados mínimos completos] / registrar auditoria
PENDENTE --> PENDENTE : editar\n[dados ainda incompletos] / atualizar pendências
PUBLICADO --> PENDENTE : editar\n[cadastro deixa de atender RN-068] / ocultar
PUBLICADO --> INATIVO : desativar / ocultar equipamento\ne conteúdos vinculados (RN-071, RN-072)
INATIVO --> PENDENTE : reativar / exigir nova\nverificação dos dados mínimos

INATIVO -[#B91C1C,dashed]-> PUBLICADO : publicar [sem reativar] / BLOQUEAR\n<<transição inválida>>

note right of INATIVO
  Enquanto o equipamento estiver inativo,
  atrações e outros conteúdos vinculados
  não podem ficar visíveis ao público
  (RN-071 e RN-072).
end note

@enduml
```
