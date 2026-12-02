~~~text
@startuml
title ACT — Autenticar administrador (UC-038)

skinparam shadowing false
skinparam activity {
  BackgroundColor #F8FAFC
  BorderColor #334155
  DiamondBackgroundColor #FEF3C7
  DiamondBorderColor #92400E
  StartColor #0F172A
  EndColor #0F172A
}

|Administrador|
start
:Solicitar acesso à área administrativa;

|Sistema Cariri Cultural|
:Solicitar as credenciais;

|Administrador|
:Informar e-mail e senha;

|Sistema Cariri Cultural|
:Validar as credenciais;

if (Credenciais válidas?) then (sim)
  :Verificar o estado da conta;
else (não)
  :Informar que a autenticação não foi concluída\ne permitir nova tentativa (E1);
  stop
endif

if (Conta ativa?) then (sim)
  :Identificar o perfil administrativo\ne os locais vinculados;
else (não)
  :Negar o acesso e orientar contato com\no responsável pela plataforma (E2);
  stop
endif

if (O perfil exige vínculo com local?) then (sim)
  if (Existe vínculo administrativo válido?) then (sim)
    :Definir as permissões do perfil\ne do local vinculado;
  else (não)
    :Definir somente as permissões que\nnão dependem de vínculo (A1);
    :Informar a limitação ao administrador;
  endif
else (não)
  :Definir as permissões do perfil administrativo;
endif

:Criar a sessão com as permissões autorizadas;
:Liberar a área administrativa;
stop

legend bottom
  Fluxos cobertos: principal, A1 (conta sem vínculo com local),
  E1 (credenciais inválidas) e E2 (conta inativa).
  A call deve confirmar decisões e eventuais ajustes antes da aprovação.
endlegend
@enduml
~~~
