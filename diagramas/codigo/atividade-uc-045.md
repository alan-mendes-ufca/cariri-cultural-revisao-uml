~~~text
@startuml
title ACT — Editar oferta (UC-045)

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
  :Encerrar sem alterar ofertas (UC-038);
  stop
endif

:Listar as ofertas do escopo autorizado;

|Administrador do estabelecimento|
:Selecionar uma oferta;

|Sistema Cariri Cultural|
:Localizar a oferta e verificar o vínculo com\no estabelecimento administrado (RN-066, RN-071);

if (Oferta pertence ao escopo?) then (sim)
  :Apresentar os dados atuais;
else (não)
  :Negar a edição (E1);
  stop
endif

|Administrador do estabelecimento|
:Alterar os dados da oferta;

if (Confirmar a edição?) then (sim)
else (não)
  |Sistema Cariri Cultural|
  :Encerrar sem alterar a oferta (A2);
  stop
endif

|Sistema Cariri Cultural|
:Validar os dados informados\ne os dados mínimos da oferta;

if (Dados válidos e completos?) then (sim)
else (não)
  :Identificar os campos que precisam\nde correção e não salvar (E2);
  stop
endif

if (Estabelecimento vinculado está ativo?) then (sim)
  :Atualizar a visibilidade da oferta;
else (não)
  :Manter a oferta no estado PENDENTE\ne informar a dependência do vínculo (A1);
endif

:Salvar a alteração;

if (Salvamento concluído?) then (sim)
  :Preservar o conteúdo anterior e registrar\na operação de auditoria (RN-075, RN-076);
else (não)
  :Manter os dados anteriores, informar a falha\ne permitir nova tentativa (E3);
  stop
endif

:Apresentar a confirmação da atualização;
stop

legend bottom
  Fluxos cobertos: principal, A1 (estabelecimento inativo),
  A2 (cancelamento), E1 (fora do escopo), E2 (dados inválidos)
  e E3 (falha ao salvar).
endlegend
@enduml
~~~
