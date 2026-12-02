```text
@startuml
title ACT04 — Cadastrar equipamento cultural (UC-034)
caption Autor: Gabriel | Revisor: Cícero

skinparam shadowing false
skinparam activity {
  BackgroundColor #F8FAFC
  BorderColor #334155
  DiamondBackgroundColor #FEF3C7
  DiamondBorderColor #92400E
  StartColor #0F172A
  EndColor #0F172A
}

|Administrador da plataforma|
start
:Iniciar o cadastro de um equipamento cultural;

|Sistema Cariri Cultural|
:Incluir UC-038 para confirmar a sessão\nadministrativa (RN-023);

if (Sessão administrativa autorizada?) then (sim)
else (não)
  :Negar o cadastro e não criar\nregistro público (E1);
  stop
endif

|Administrador da plataforma|
:Informar identificação, localização,\nfuncionamento, responsável, CNPJ quando\naplicável e demais dados exigidos;

|Sistema Cariri Cultural|
:Validar os dados mínimos do cadastro (RN-068);
:Verificar duplicidade por CNPJ ou por\nnome, endereço e categoria (RN-095);

if (Equipamento já cadastrado?) then (sim)
  :Informar a existência do cadastro;
  :Direcionar o administrador para o UC-035 (A2);
  stop
else (não)
  :Registrar o equipamento;
  :Registrar responsável, data, hora, ação e\nrecurso na auditoria (RN-076);

  if (Dados mínimos completos?) then (sim)
    :Definir estado PUBLICADO e\ndisponibilizar o equipamento (RN-068);
  else (não)
    :Definir estado PENDENTE e informar\nos campos necessários (A1 / RN-068);
  endif

  :Apresentar confirmação, identificador\ne estado do equipamento;
endif

stop

legend bottom
  Fluxos cobertos: principal, A1 (dados pendentes),
  A2 (cadastro duplicado) e E1 (sessão não autorizada).
endlegend
@enduml
```
