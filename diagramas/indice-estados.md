# Diagramas de estados

## Estados do Equipamento Cultural

**Responsável:** Gabriel · Tarefa: [#18](https://gitlab.com/ufca/cct/curso-engenharia-de-software/es-mds-2026-2/cariri-cultural/-/work_items/18) · [página do diagrama](../modelos/estados-equipamento-cultural)

![Diagrama de estados do Equipamento Cultural](../docs/diagramas/estados-equipamento-cultural.png)

- [Código PlantUML](diagramas/codigo/estado-equipamento-cultural)

## Estados da Oferta

**Responsável:** Alan · Tarefa: [#17](https://gitlab.com/ufca/cct/curso-engenharia-de-software/es-mds-2026-2/cariri-cultural/-/work_items/17) · [página do diagrama](../modelos/estados-oferta)

![Diagrama de estados da Oferta](../docs/diagramas/estados-oferta.png)

**ST02** · Autor: Alan · Revisor: Gabriel. Mostra o ciclo de vida de uma oferta com os estados de `EnumEstadoPublicacao` (CLS01): nasce `PUBLICADO` ou `PENDENTE` conforme os dados mínimos e o estabelecimento ativo (UC-044), alterna entre esses dois estados nas edições (UC-045) e quando o estabelecimento é inativado, e termina `INATIVO` pela remoção (UC-046) ou `ARQUIVADO` pela expiração da validade (RN-073). As setas tracejadas em vermelho são transições inválidas que o sistema bloqueia.

A issue #17 propunha os estados rascunho, ativa, expirada e removida. Eles correspondem, nessa ordem, a `PENDENTE`, `PUBLICADO`, `ARQUIVADO` e `INATIVO`; foram usados os nomes do diagrama de classes para manter a consistência.

- [Código PlantUML](diagramas/codigo/estado-oferta)

## Estados do Evento

**Responsável:** Alan · Casos de uso: [UC-090](../casos-de-uso/UC-090) e [UC-009](../casos-de-uso/UC-009) · [página do diagrama](../modelos/estados-evento)

![Diagrama de estados do Evento](../docs/diagramas/estados-evento.png)

**ST04** · Autor: Alan. Ciclo de vida de um evento com os estados de `EnumEstadoPublicacao` (CLS01). O evento nasce `PUBLICADO` ou `PENDENTE` conforme os dados mínimos e a sede publicada (UC-090). Alterna entre esses dois estados quando a sede muda de estado. Termina `ARQUIVADO` quando o período acaba (RN-084) ou `INATIVO` quando é cancelado, podendo ser reativado. Em linguagem do dia a dia: pendente, ativo, expirado e cancelado correspondem a `PENDENTE`, `PUBLICADO`, `ARQUIVADO` e `INATIVO`. As setas tracejadas em vermelho são transições que o sistema bloqueia.

- [Código PlantUML](diagramas/codigo/estado-evento)
