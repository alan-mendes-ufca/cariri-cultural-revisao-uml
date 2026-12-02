# Diagramas — UC-034, UC-006 e Equipamento Cultural

Diagramas preparados por **Gabriel** para validação da equipe e revisão de **Cícero**.

> **Status:** rascunhos publicados na wiki. A call da equipe ainda precisa confirmar ou editar as decisões abaixo. Depois da call, registrar data, participantes e justificativas nas issues correspondentes.

## ACT04 — Atividade de cadastrar equipamento cultural (UC-034)

![ACT04 — Cadastrar equipamento cultural](../docs/diagramas/atividade-uc-034.png)

- [**Código PlantUML na wiki**](diagramas/codigo/atividade-uc-034)
- [**Arquivo PlantUML editável**](../docs/diagramas/atividade-uc-034.puml)
- Issue relacionada: #15

O diagrama cobre o fluxo principal, A1 (dados pendentes), A2 (cadastro duplicado) e E1 (sessão não autorizada), com as RN-023, RN-068, RN-076 e RN-095.

## ST03 — Máquina de estados do Equipamento Cultural

![ST03 — Estados do Equipamento Cultural](../docs/diagramas/estados-equipamento-cultural.png)

- [**Código PlantUML na wiki**](diagramas/codigo/estado-equipamento-cultural)
- [**Arquivo PlantUML editável**](../docs/diagramas/estados-equipamento-cultural.puml)
- Issue relacionada: #18

Foram modelados PENDENTE, PUBLICADO e INATIVO. A publicação direta de um equipamento INATIVO, sem reativação e nova verificação dos dados mínimos, aparece como transição inválida e bloqueada.

## SEQ07 — Sequência de cadastrar equipamento cultural (UC-034)

![SEQ07 — Cadastrar equipamento cultural](../docs/diagramas/sequencia-uc-034.png)

- [**Código PlantUML na wiki**](diagramas/codigo/sequencia-uc-034)
- [**Arquivo PlantUML editável**](../docs/diagramas/sequencia-uc-034.puml)
- Issue relacionada: #22

A sequência cobre autorização da sessão, validação, detecção de duplicidade, criação do equipamento, definição do estado e registro de auditoria.

## SEQ08 — Sequência de consultar perfil do local (UC-006)

![SEQ08 — Consultar perfil do local](../docs/diagramas/sequencia-uc-006.png)

- [**Código PlantUML na wiki**](diagramas/codigo/sequencia-uc-006)
- [**Arquivo PlantUML editável**](../docs/diagramas/sequencia-uc-006.puml)
- Issue relacionada: #28

A sequência cobre localização do cadastro, condição de publicação, procedência, consolidação do perfil, horário especial, mídias e exibição ao visitante.

## Decisões pendentes da call

- SEQ07 e SEQ08 já utilizam as classes e os métodos publicados no CLS01 da issue #10.
- Decidir se o estado ARQUIVADO, presente em `EnumEstadoPublicacao`, entra no ST03.
- Decidir se UC-071 continua como caso de uso independente ou se a procedência permanece como operação interna de UC-006.
- Registrar data, participantes, decisões e justificativas nas issues #15, #18, #22 e #28.
- Solicitar a revisão de Cícero quanto a notação UML, clareza, adequação ao problema e consistência.
