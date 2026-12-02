~~~text
@startuml
title SEQ03 — Autenticar administrador (UC-038)
caption Autor: Neto | Revisor: Alan | Operações alinhadas ao diagrama de classes v1

skinparam shadowing false
skinparam sequence {
  ParticipantBackgroundColor #F8FAFC
  ParticipantBorderColor #334155
  LifeLineBorderColor #64748B
  ArrowColor #334155
  GroupBorderColor #64748B
  GroupBackgroundColor #F8FAFC
}

actor Administrador as admin
participant AbcAdministrador as administrador
participant Sessao as sessao

admin -> administrador : getAuthenticated(email, senha)

alt credenciais inválidas (E1)
  administrador --> admin : null
else credenciais válidas
  administrador --> admin : AbcAdministrador(id, ativo, perfil, vínculos)

  alt conta inativa (E2)
    note right of admin
      Acesso negado:
      conta inativa.
    end note
  else conta ativa
    admin -> sessao : create(administradorId)
    sessao --> admin : Sessao(token, inicio, expiraEm)

    opt conta sem vínculo com local (A1)
      note right of admin
        Sessão iniciada só com as permissões
        que não dependem de vínculo; o sistema
        informa a limitação ao administrador.
      end note
    end

    admin -> sessao : findOneValidByToken(token)

    alt token inválido ou expirado
      sessao --> admin : null
    else token válido
      sessao --> admin : Sessao
    end
  end
end

note over administrador, sessao
  O diagrama usa apenas os métodos definidos para SEQ03:
  AbcAdministrador.getAuthenticated, Sessao.create e
  Sessao.findOneValidByToken. As condições usam os dados retornados.
end note
@enduml
~~~
