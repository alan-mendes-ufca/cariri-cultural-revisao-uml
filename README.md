# Cariri Cultural

Implementação do TP1 de Modelagem de Software (UFCA 2026.2, Equipe 2).
A modelagem (casos de uso, CLS01, atividades, estados e sequências) está na
[wiki do projeto](https://gitlab.com/ufca/cct/curso-engenharia-de-software/es-mds-2026-2/cariri-cultural/-/wikis/home).

| Pasta | O que é |
| --- | --- |
| [`api/`](api) | API REST em **Next.js** (pages/api), com **SQLite**. Mesma organização do [nextlab](https://github.com/alan-mendes-ufca/nextlab.tec.br): `pages/api/v1`, `models/`, `infra/controller.js`, `infra/errors.js`, migrations e testes de integração com Jest. |
| [`mobile/`](mobile) | App **React Native** (Expo, TypeScript) que consome a API. Roda no Android, no iOS e no navegador. |

## Como rodar

Requisitos: Node.js 24 ou mais novo (usa o módulo nativo `node:sqlite`; não precisa de Docker).

```bash
# 1. API (http://localhost:3000): recria o banco, aplica as migrations e o seed
cd api
npm install
npm run dev

# 2. App (em outro terminal)
cd mobile
npm install
npx expo start          # w = navegador, a = Android, i = iOS, ou leia o QR code no Expo Go
```

No emulador Android, a API fica em `http://10.0.2.2:3000`; num celular físico, use o IP da máquina:

```bash
EXPO_PUBLIC_API_URL=http://192.168.0.10:3000 npx expo start
```

Testes da API (sobe o Next, roda o Jest e derruba o servidor):

```bash
cd api && npm test
```

### Contas de teste

Ficam em [`api/infra/seed.js`](api/infra/seed.js), com a senha na constante `SENHA_TESTE`. Há uma conta por perfil
(plataforma, equipamento, estabelecimento), uma conta inativa (UC-038 E2) e uma sem vínculo (UC-038 A1).

### Dados do seed

Os **locais são reais** (Estátua do Padre Cícero no Horto, Museu de Paleontologia de Santana do Cariri, Centro de Cultura
Mestre Noza, Fundação Casa Grande, Memorial Padre Cícero, Coisas do Sertão, Budega Cariri, Churrascaria Mão de Vaca).
Endereços, telefones e horários vêm das fontes citadas no campo `fonteDados` de cada local (Diário do Nordeste, O Povo,
CNN Brasil, Wikipédia, URCA, Wanderlog), consultadas em 30/11/2026. Quando as fontes divergem ou não informam, o campo
fica vazio e o local fica pendente, em vez de receber um dado inventado.

As **fotos** são do Wikimedia Commons, com autor e licença na legenda ([`api/infra/fotos-commons.json`](api/infra/fotos-commons.json)).
Nos restaurantes não há foto livre do local: as imagens são ilustrativas, de pratos típicos, e aparecem com esse selo.
As **ofertas** são fictícias e dizem isso na descrição.

## Do modelo para o código

| CLS01 | Implementação |
| --- | --- |
| `AbcLocal` (abstrata) | [`api/models/AbcLocal.js`](api/models/AbcLocal.js): lança erro se instanciada diretamente |
| `EquipamentoCultural`, `EstabelecimentoGastronomico`, `Evento` | subclasses em `api/models/`, cada uma com `getMissingData()` e `aoMudarEstado()` próprios |
| `AbcAdministrador` e 3 especializações | `api/models/Administrador*.js`: cada uma redefine `can(acao, recurso)` |
| `Atracao`, `Oferta`, `Sessao`, `RegistroAuditoria`, `Categoria`, `HorarioFuncionamento`, `Imagem` | um arquivo por classe em `api/models/`, com os métodos `static` do diagrama |
| `EnumEstadoPublicacao`, `EnumTipoAcao`, `EnumFormatoAtendimento` | [`api/models/enums.js`](api/models/enums.js) |
| Herança `AbcLocal` / `AbcAdministrador` | uma tabela por hierarquia (`locais.tipo_local`, `administradores.tipo_admin`) em [`001`](api/infra/migrations/001_create-catalogo.sql) e [`002`](api/infra/migrations/002_create-acesso-e-auditoria.sql) |
| Composição (`oferece`, `divulga`, `funciona em`, `exibe`) | `NOT NULL` + `ON DELETE CASCADE` |
| `administra` 0..1–0..* (equipamento e estabelecimento) | `locais.administrador_id`, nulo enquanto o local não tem administrador |
| `classificado em` 0..*–1..* | tabela `locais_categorias`; o mínimo de uma categoria é validado em `AbcLocal.validateRequired` |
| `sedia` 0..1–0..* com `{a sede não é um Evento}` | `locais.local_sede_id`; a restrição é validada em `Evento.validateSede` e garantida no banco pelos gatilhos `locais_sede_nao_e_evento_insert` e `_update` |

## Rastreabilidade

| Cenário | Modelos | Classes e métodos | Endpoint / tela | Como demonstrar |
| --- | --- | --- | --- | --- |
| Pesquisar e filtrar | UC-004, UC-005, UC-069 | `Categoria.validateApproved`, `AbcLocal.validateSearchParams`, `findAllByTermo`, `findAllByCategorias` | `GET /api/v1/locais` · tela Explorar | buscar "padre cícero"; filtrar Museu + Memorial (A2); termo "a" (E2); categoria "Balada" (E1) |
| Consultar perfil | UC-006, SEQ08 | `AbcLocal.findOnePublishedById`, `isOpenAt`, `HorarioFuncionamento.covers`, `getAlertaProcedencia` | `GET /api/v1/locais/:id` · tela Perfil | Museu de Paleontologia (fonte de 2024 → alerta E2); Mestre Noza pendente (E1) |
| Autenticar | UC-038, SEQ03 | `AbcAdministrador.getAuthenticated`, `Sessao.create`, `Sessao.findOneValidByToken` | `POST /api/v1/sessoes` · tela Login | senha errada (E1), conta inativa (E2), sem vínculo (A1) |
| Cadastrar equipamento | UC-034, SEQ07, ST03 | `AdministradorPlataforma.can`, `EquipamentoCultural.validateUniqueNome`, `create`, `publish`, `RegistroAuditoria.create` | `POST /api/v1/equipamentos` · Painel › Cadastrar | sem fotos fica PENDENTE (A1); nome repetido (A2) |
| Ciclo do equipamento | ST03 | `publish`, `inactivate`, `reactivate`, `aoMudarEstado` → `Atracao.updateVisibility` | `POST /api/v1/locais/:id/estado` · Painel | desativar some da busca e oculta atrações; publicar inativo é bloqueado |
| Cadastrar atração | UC-039, ACT02, SEQ05 | `AdministradorEquipamento.can`, `Atracao.create`, `getMissingData`, `updateVisibility` | `POST /api/v1/equipamentos/:id/atracoes` · Atrações | com e sem dados mínimos (A1); equipamento de outro admin (E1) |
| Editar/remover atração | UC-040, UC-041 | `Atracao.update`, `Atracao.inactivateById` | `PATCH`/`DELETE /api/v1/atracoes/:id` | remover duas vezes (E2); histórico em `/api/v1/auditoria` |
| Cadastrar evento | UC-090, ST04 | `AbcAdministrador.can`, `Evento.validatePeriodo`, `validateSede`, `create`, `publish`, `RegistroAuditoria.create` | `POST /api/v1/eventos` · Painel › Eventos › Novo evento | fim antes do início (E2); sede = outro evento (E3); sede de outro admin (E1); sem descrição → PENDENTE (A1) |
| Agenda e ciclo do evento | UC-009, ST04, RN-084 | `AbcLocal.findAllEventosAgenda`, `Evento.expireFinished` (middleware `controller.expireEventos`), `updateVisibility`, `inactivate`, `reactivate` | `GET /api/v1/locais/:id` (campo `eventos`) · Perfil › Agenda; `POST /api/v1/locais/:id/estado` · Eventos | Coisas do Sertão mostra o Forró; o Show de São João (encerrado) é arquivado na primeira leitura; Sarau no Memorial (sede inativa) fica PENDENTE |
| Ciclo da oferta | UC-044/045/046, SEQ06, SEQ04, ST02 | `Oferta.create`, `update`, `inactivateById`, `expireOverdue`, `updateVisibility` | `/api/v1/estabelecimentos/:id/ofertas`, `/api/v1/ofertas/:id` · Ofertas | período inválido (E2); oferta na Budega (não publicada) → PENDENTE (A1); editar ARQUIVADO bloqueado |

## Diferenças em relação aos modelos

Precisam entrar nas atas e, se a equipe concordar, nos diagramas:

- `AbcLocal.inactivate()` e `reactivate()` não existem no CLS01, mas são os eventos "desativar" e "reativar" do ST03.
- `AbcLocal.getAlertaProcedencia()`, `getPendencias()` e `toPerfil()` são auxiliares de apresentação (UC-006 E2, A1 dos cadastros).
- O cadastro de `Evento` está no UC-090, criado fora dos 14 casos priorizados para completar a agenda do UC-009. Os eventos da seed são fictícios e dizem isso na descrição.
- O vínculo `administra` não é criado por nenhum dos 14 casos de uso: vem da seed (limitação assumida).
- O app envia o token no cabeçalho `Authorization: Bearer`; o nextlab usa só cookie.
- RN-014 (três fotos reais): para estabelecimentos gastronômicos aceitamos fotos ilustrativas, porque não há fotos livres
  dos restaurantes. Equipamentos culturais continuam exigindo fotos reais.
- O contato deixou de ser dado mínimo de publicação do local, e a acessibilidade deixou de ser dado mínimo da atração:
  muitas fontes públicas não informam esses campos.
