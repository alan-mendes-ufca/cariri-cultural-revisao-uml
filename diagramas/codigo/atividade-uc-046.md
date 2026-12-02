~~~text
@startuml
title ACT — Remover oferta (UC-046)

skinparam shadowing false
skinparam activity {
  BackgroundColor #F8FAFC
  BorderColor #334155
  DiamondBackgroundColor #FEF3C7
  DiamondBorderColor #92400E
  StartColor #0F172A
  EndColor #0F172A
}

|Administrador do estabelecimento|
start
:Solicitar o gerenciamento de ofertas;

|Sistema Cariri Cultural|
:Incluir UC-038 para confirmar a sessão\nadministrativa (RN-023);

if (Sessão administrativa autorizada?) then (sim)
else (não)
  :Encerrar sem alterar ofertas;
  stop
endif

:Listar as ofertas do escopo autorizado;

|Administrador do estabelecimento|
:Selecionar uma oferta ativa e solicitar a remoção;

|Sistema Cariri Cultural|
:Localizar a oferta e verificar seu estado;

if (Oferta existe e está ativa?) then (sim)
else (não)
  :Informar que a operação não pode\nser concluída (E2);
  stop
endif

:Verificar o vínculo com o estabelecimento\nadministrado (RN-066);

if (Oferta pertence ao escopo?) then (sim)
  :Solicitar a confirmação da remoção;
else (não)
  :Negar a remoção (E1);
  stop
endif

|Administrador do estabelecimento|
if (Confirmar a remoção?) then (sim)
else (não)
  |Sistema Cariri Cultural|
  :Manter a oferta sem alterações (A1);
  stop
endif

|Sistema Cariri Cultural|
:Marcar a oferta como INATIVA e retirá-la\nda exibição pública;
:Preservar o conteúdo anterior e registrar\na operação de auditoria (RN-075, RN-076);

if (Inativação e auditoria registradas?) then (sim)
  :Apresentar a confirmação da remoção;
else (não)
  :Restaurar o estado anterior, informar a falha\ne permitir nova tentativa (E3);
  stop
endif

stop

legend bottom
  Fluxos cobertos: principal, A1 (cancelamento),
  E1 (fora do escopo), E2 (oferta inexistente ou inativa)
  e E3 (falha ao registrar a inativação).
  A expiração automática da RN-073 não inicia este caso de uso.
endlegend
@enduml
~~~
