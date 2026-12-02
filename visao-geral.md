# Cariri Cultural

Cariri Cultural é um sistema de apoio ao turismo e à descoberta da cultura regional do Cariri cearense. Ele reúne, em um só lugar, informações públicas sobre equipamentos culturais, atrações, eventos e estabelecimentos gastronômicos da região.

Este é o projeto do TP1 de Modelagem e Design de Software (UFCA, 2026.2), desenvolvido pela Equipe 2: Alan, Cícero, Neto e Gabriel.

## Problema

As informações sobre a cultura e a gastronomia do Cariri ficam espalhadas em diferentes canais, nem sempre estão atualizadas e podem ser difíceis de encontrar. Isso dificulta o planejamento de visitas e reduz a visibilidade das iniciativas culturais e gastronômicas da região.

## Propósito

O Cariri Cultural organiza essas informações para que o visitante encontre o que fazer, onde ir e quando ir, sem precisar de cadastro. Do outro lado, os responsáveis pelos locais mantêm os próprios dados atualizados, com regras de publicação, vínculo e auditoria que garantem a confiabilidade do que é exibido.

## Funcionalidades

- Pesquisa de locais e eventos por termo.
- Filtro de locais e eventos por categoria e público.
- Perfil do local, com funcionamento, custos, regras, acessibilidade, segurança, fonte e data de verificação dos dados.
- Calendário e programação de eventos.
- Cadastro e edição de equipamentos culturais.
- Cadastro de estabelecimentos gastronômicos.
- Cadastro, edição e remoção de atrações dos equipamentos culturais.
- Cadastro, edição e remoção de ofertas (promoções, eventos e produtos especiais) dos estabelecimentos, que funcionam como espaço de **publicidade** dos locais.
- Autenticação de administradores, com acesso restrito aos locais que cada um administra.

## Atores

| Ator                                               | Papel no sistema                                                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Visitante**                                      | Pesquisa, filtra e consulta informações públicas sobre locais e eventos, sem autenticação.                    |
| **Administrador da plataforma**                    | Cadastra e edita equipamentos culturais e cadastra estabelecimentos gastronômicos.                            |
| **Administrador de equipamento cultural**          | Cadastra, edita e remove as atrações do equipamento que administra.                                           |
| **Administrador de estabelecimento gastronômico**  | Cadastra, edita e remove as ofertas dos estabelecimentos que administra (perfil de gestão do estabelecimento). |

Os nomes são os mesmos do [diagrama de casos de uso](casos-de-uso/diagrama-base-ihc). Só os administradores têm conta.

## Escopo

O escopo foi **aprovado pelo professor em 05/11/2026** ([issue #1](https://gitlab.com/ufca/cct/curso-engenharia-de-software/es-mds-2026-2/cariri-cultural/-/work_items/1)).

| Dentro do TP1                                                                                     | Fora do TP1                                                                                   |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 14 casos de uso priorizados: UC-004, 005, 006, 009, 034, 035, 038, 039, 040, 041, 043, 044, 045 e 046. | **Reserva** (UC-081, 082 e 083).                                                              |
| Validação de busca e procedência dos dados, tratadas como regras internas dos casos principais.   | **Pagamento** de anúncios ou ofertas.                                                         |
| Publicidade dos locais por meio das ofertas.                                                      | Integração com sistemas próprios de restaurantes, equipamentos culturais ou pagamento.        |

**Por que reserva ficou de fora:** o professor sugeriu contemplar reserva, mas a equipe decidiu em 11/11 manter o Cariri Cultural como um sistema de turismo e informação. Reservar exigiria integrar com os sistemas que cada estabelecimento já usa, o que foge do objetivo do trabalho.

## Documentação

| Artefato                                                          | Descrição                                               |
| ----------------------------------------------------------------- | ------------------------------------------------------- |
| [Casos de uso](casos-de-uso/indice)                               | Diagrama e especificações descritivas.                  |
| [Diagrama de classes (CLS01)](classes/diagrama-de-classes)        | Classes do domínio, atributos, relacionamentos e métodos. |
| [Diagramas de atividades](diagramas/indice-diagramas)             | Fluxo de cada caso de uso, com alternativos e exceções. |
| [Diagramas de estados](diagramas/indice-estados)                  | Ciclo de vida do equipamento cultural e da oferta.      |
| [Diagramas de sequência](diagramas/indice-sequencia)              | Troca de mensagens entre as classes em cada caso de uso. |
| [Regras de negócio](referencias-ihc/business-rules)               | Regras herdadas do trabalho de IHC.                     |

## Referências

Esta visão geral adapta material da wiki do trabalho de IHC da equipe 6 (ES-IHC-ER-2026-01). As regras de negócio reaproveitadas estão identificadas na seção de referências desta wiki.
