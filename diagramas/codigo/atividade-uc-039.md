```text
@startuml
title ACT02 — Cadastrar atração (UC-039)
caption Autor: Alan | Revisor: Gabriel

skinparam shadowing false
skinparam activity {
  BackgroundColor #F8FAFC
  BorderColor #334155
  DiamondBackgroundColor #FEF3C7
  DiamondBorderColor #92400E
  StartColor #0F172A
  EndColor #0F172A
}

|Administrador de equipamento cultural|
start
:Solicitar o cadastro de uma atração;

|Sistema Cariri Cultural|
:Incluir UC-038 para autenticar
o administrador (RN-023);
:Verificar se o administrador gerencia
o equipamento cultural (RN-066);

if (Administra o equipamento?) then (não)
  :E1 — Negar o cadastro (RN-066); <<#FEE2E2>>
  stop
else (sim)
endif

:Solicitar os dados da atração;

repeat
  |Administrador de equipamento cultural|
  :Informar título, descrição, horários de visitação,
  localização, valor de ingresso (quando houver),
  acessibilidade, adequação infantil,
  segurança do entorno e contato (RN-012);

  if (Confirmar o cadastro?) then (não)
    :A2 — Cancelar antes de confirmar
    (o sistema encerra o fluxo
    sem salvar a atração); <<#DBEAFE>>
    stop
  else (sim)
  endif

  |Sistema Cariri Cultural|
  :Validar os dados informados;
  backward:E2 — Indicar os campos a corrigir
  sem salvar a atração;
repeat while (Dados válidos?) is (não) not (sim)

:Validar os dados mínimos (RN-068);
:Verificar se o equipamento vinculado
está ativo (RN-071);

if (Dados mínimos completos
e equipamento ativo?) then (sim)
  :Salvar a atração com estado PUBLICADO;
else (não)
  :A1 — Salvar a atração com estado PENDENTE,
  fora da exibição pública (RN-068, RN-072); <<#DBEAFE>>
  :Informar o que falta para publicar; <<#DBEAFE>>
endif

:Registrar a operação na auditoria (RN-076);

|Administrador de equipamento cultural|
:Visualizar a atração cadastrada
e o estado de publicação;
stop
@enduml
```
