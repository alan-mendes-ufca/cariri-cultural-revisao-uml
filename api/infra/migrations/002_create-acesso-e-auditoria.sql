-- Pacote "Acesso e auditoria" do CLS01.
-- AbcAdministrador e as três especializações ficam em uma tabela, com tipo_admin.

CREATE TABLE administradores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo_admin TEXT NOT NULL CHECK (tipo_admin IN ('AdministradorPlataforma', 'AdministradorEquipamento', 'AdministradorEstabelecimento')),
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  senha_hash TEXT NOT NULL,
  ativo INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE sessoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  administrador_id INTEGER NOT NULL REFERENCES administradores(id), -- inicia (1--0..*)
  inicio TEXT NOT NULL,
  expira_em TEXT NOT NULL
);

CREATE TABLE registros_auditoria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  administrador_id INTEGER NOT NULL REFERENCES administradores(id), -- responsável por
  data_hora TEXT NOT NULL,
  tipo_acao TEXT NOT NULL CHECK (tipo_acao IN ('CRIACAO', 'EDICAO', 'REMOCAO', 'ASSOCIACAO')),
  recurso_afetado TEXT NOT NULL,
  id_recurso INTEGER NOT NULL,
  conteudo_anterior TEXT -- RN-075: histórico do conteúdo antes da alteração
);
