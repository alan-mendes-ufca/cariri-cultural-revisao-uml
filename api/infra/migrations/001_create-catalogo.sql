-- Pacote "Catálogo" do CLS01.
-- AbcLocal e suas três especializações ficam em uma única tabela (herança
-- por tabela única): a coluna tipo_local diz qual subclasse a linha representa
-- e as colunas específicas de cada subclasse ficam nulas nas outras.

CREATE TABLE categorias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL UNIQUE COLLATE NOCASE,
  aprovada INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE locais (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo_local TEXT NOT NULL CHECK (tipo_local IN ('EquipamentoCultural', 'EstabelecimentoGastronomico', 'Evento')),

  -- AbcLocal
  nome TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  cidade TEXT NOT NULL,
  endereco TEXT NOT NULL DEFAULT '',
  palavras_chave TEXT NOT NULL DEFAULT '[]', -- lista JSON (String [*])
  contato TEXT NOT NULL DEFAULT '',
  cnpj TEXT,
  acessibilidade TEXT NOT NULL DEFAULT '',
  adequacao_infantil TEXT NOT NULL DEFAULT '',
  informacoes_seguranca TEXT NOT NULL DEFAULT '',
  regras_do_local TEXT NOT NULL DEFAULT '',
  fonte_dados TEXT NOT NULL DEFAULT '',
  data_ultima_verificacao TEXT,
  estado TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (estado IN ('PENDENTE', 'PUBLICADO', 'INATIVO', 'ARQUIVADO')),

  -- administra: AdministradorEquipamento 0..1--0..* / AdministradorEstabelecimento 0..1--0..*.
  -- Nulo enquanto o local não tem administrador (nasce assim no UC-034 e no UC-043).
  administrador_id INTEGER REFERENCES administradores(id),

  -- EquipamentoCultural
  tipo TEXT,
  valor_entrada REAL,
  servicos_disponiveis TEXT,

  -- EstabelecimentoGastronomico
  cardapio TEXT,
  faixa_precos TEXT,
  couvert_artistico REAL,
  formato_atendimento TEXT CHECK (formato_atendimento IS NULL OR formato_atendimento IN ('MESA_COM_GARCOM', 'SELF_SERVICE', 'RODIZIO', 'BALCAO', 'FILA', 'OUTRO')),

  -- Evento
  inicio TEXT,
  fim TEXT,
  programacao_musical TEXT,
  local_sede_id INTEGER REFERENCES locais(id), -- sedia (0..1)

  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- sedia + {a sede não é um Evento} (CLS01). A FK só garante que a sede existe;
-- o tipo da sede está em outra linha, o que um CHECK não consegue consultar,
-- por isso a regra fica em gatilhos. Mesma regra de Evento.validateSede (UC-090 E3).
CREATE TRIGGER locais_sede_nao_e_evento_insert
BEFORE INSERT ON locais
WHEN NEW.local_sede_id IS NOT NULL
  AND (SELECT tipo_local FROM locais WHERE id = NEW.local_sede_id) = 'Evento'
BEGIN
  SELECT RAISE(ABORT, 'A sede não pode ser um Evento ({a sede não é um Evento}, CLS01).');
END;

CREATE TRIGGER locais_sede_nao_e_evento_update
BEFORE UPDATE OF local_sede_id ON locais
WHEN NEW.local_sede_id IS NOT NULL
  AND (SELECT tipo_local FROM locais WHERE id = NEW.local_sede_id) = 'Evento'
BEGIN
  SELECT RAISE(ABORT, 'A sede não pode ser um Evento ({a sede não é um Evento}, CLS01).');
END;

-- classificado em: AbcLocal 0..* -- 1..* Categoria. Um local pode ter várias
-- categorias (ex.: "Museu" e "Família"). O mínimo de uma é garantido pelo
-- modelo (AbcLocal.validateRequired), já que o SQLite não expressa 1..* em DDL.
CREATE TABLE locais_categorias (
  local_id INTEGER NOT NULL REFERENCES locais(id) ON DELETE CASCADE,
  categoria_id INTEGER NOT NULL REFERENCES categorias(id),
  PRIMARY KEY (local_id, categoria_id)
);

-- RN-095: CNPJ não se repete entre estabelecimentos.
CREATE UNIQUE INDEX locais_cnpj_unico
  ON locais (cnpj) WHERE cnpj IS NOT NULL;

CREATE TABLE horarios_funcionamento (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  local_id INTEGER NOT NULL REFERENCES locais(id) ON DELETE CASCADE, -- composição
  dia_semana INTEGER CHECK (dia_semana BETWEEN 0 AND 6),
  data TEXT,
  abertura TEXT NOT NULL,
  fechamento TEXT NOT NULL,
  excepcional INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE atracoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  equipamento_id INTEGER NOT NULL REFERENCES locais(id) ON DELETE CASCADE, -- oferece (composição)
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  horarios_visitacao TEXT NOT NULL DEFAULT '',
  localizacao TEXT NOT NULL DEFAULT '',
  valor_ingresso REAL,
  acessibilidade TEXT NOT NULL DEFAULT '',
  adequacao_infantil TEXT NOT NULL DEFAULT '',
  seguranca_entorno TEXT NOT NULL DEFAULT '',
  contato TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (estado IN ('PENDENTE', 'PUBLICADO', 'INATIVO', 'ARQUIVADO')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE imagens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  local_id INTEGER REFERENCES locais(id) ON DELETE CASCADE,
  atracao_id INTEGER REFERENCES atracoes(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  legenda TEXT NOT NULL DEFAULT '',
  data_registro TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  foto_real INTEGER NOT NULL DEFAULT 1,
  CHECK ((local_id IS NULL) <> (atracao_id IS NULL)) -- exibida por um local OU por uma atração
);

CREATE TABLE ofertas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  estabelecimento_id INTEGER NOT NULL REFERENCES locais(id) ON DELETE CASCADE, -- divulga (composição)
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  responsavel TEXT NOT NULL DEFAULT '',
  inicio_validade TEXT NOT NULL,
  fim_validade TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (estado IN ('PENDENTE', 'PUBLICADO', 'INATIVO', 'ARQUIVADO')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
