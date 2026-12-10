BEGIN;

-- ==========================================
-- CAMPUS
-- ==========================================

CREATE TABLE campus (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    sigla VARCHAR(30) NOT NULL UNIQUE
);

-- ==========================================
-- USUÁRIOS
-- ==========================================

CREATE TABLE usuario (
    id SERIAL PRIMARY KEY,
    campus_id INTEGER NOT NULL REFERENCES campus(id),
    matricula VARCHAR(30) NOT NULL UNIQUE,
    nome VARCHAR(200) NOT NULL,
    email VARCHAR(200) NOT NULL UNIQUE,
    telefone VARCHAR(20),

    tipo VARCHAR(20) NOT NULL CHECK (
        tipo IN ('ALUNO', 'PROFESSOR', 'SERVIDOR')
    ),

    receber_email BOOLEAN NOT NULL DEFAULT TRUE,
    receber_sms BOOLEAN NOT NULL DEFAULT FALSE,

    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- VÍNCULOS COM O NUARTE
-- ==========================================

CREATE TABLE vinculo_nuarte (
    id SERIAL PRIMARY KEY,

    usuario_id INTEGER NOT NULL REFERENCES usuario(id),
    campus_id INTEGER NOT NULL REFERENCES campus(id),

    papel VARCHAR(20) NOT NULL CHECK (
        papel IN ('BOLSISTA', 'RESPONSAVEL')
    ),

    ativo BOOLEAN NOT NULL DEFAULT TRUE,

    adicionado_por INTEGER REFERENCES usuario(id),
    adicionado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    encerrado_por INTEGER REFERENCES usuario(id),
    encerrado_em TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_vinculo_nuarte_ativo
ON vinculo_nuarte (usuario_id, campus_id)
WHERE ativo = TRUE;

-- ==========================================
-- CATEGORIAS
-- ==========================================

CREATE TABLE categoria (
    id SERIAL PRIMARY KEY,
    campus_id INTEGER NOT NULL REFERENCES campus(id),

    nome VARCHAR(100) NOT NULL,
    descricao TEXT,

    ativo BOOLEAN NOT NULL DEFAULT TRUE,

    UNIQUE (campus_id, nome)
);

-- ==========================================
-- ITENS DO CATÁLOGO
-- ==========================================

CREATE TABLE item (
    id SERIAL PRIMARY KEY,

    campus_id INTEGER NOT NULL REFERENCES campus(id),
    categoria_id INTEGER NOT NULL REFERENCES categoria(id),

    nome VARCHAR(150) NOT NULL,
    descricao TEXT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'DISPONIVEL'
        CHECK (
            status IN (
                'DISPONIVEL',
                'RESERVADO',
                'EMPRESTADO',
                'MANUTENCAO'
            )
        ),

    ativo BOOLEAN NOT NULL DEFAULT TRUE,

    criado_por INTEGER REFERENCES usuario(id),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- FOTOGRAFIAS DOS ITENS
-- ==========================================

CREATE TABLE foto_item (
    id SERIAL PRIMARY KEY,

    item_id INTEGER NOT NULL REFERENCES item(id)
        ON DELETE CASCADE,

    url TEXT NOT NULL,
    principal BOOLEAN NOT NULL DEFAULT FALSE,

    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_foto_principal
ON foto_item (item_id)
WHERE principal = TRUE;

-- ==========================================
-- SOLICITAÇÕES
-- ==========================================

CREATE TABLE solicitacao (
    id SERIAL PRIMARY KEY,

    campus_id INTEGER NOT NULL REFERENCES campus(id),
    aluno_id INTEGER NOT NULL REFERENCES usuario(id),
    professor_id INTEGER NOT NULL REFERENCES usuario(id),

    finalidade TEXT NOT NULL,

    status VARCHAR(30) NOT NULL
        DEFAULT 'AGUARDANDO_PROFESSOR'
        CHECK (
            status IN (
                'AGUARDANDO_PROFESSOR',
                'INDEFERIDA_PROFESSOR',
                'AGUARDANDO_NUARTE',
                'NEGADA_NUARTE',
                'APROVADA',
                'EMPRESTADA',
                'FINALIZADA',
                'CANCELADA'
            )
        ),

    observacao_professor TEXT,
    observacao_nuarte TEXT,

    avaliado_por_nuarte INTEGER REFERENCES usuario(id),

    data_solicitacao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data_avaliacao_professor TIMESTAMPTZ,
    data_avaliacao_nuarte TIMESTAMPTZ,
    data_finalizacao TIMESTAMPTZ
);

-- ==========================================
-- ITENS DAS SOLICITAÇÕES
-- ==========================================

CREATE TABLE item_solicitacao (
    id SERIAL PRIMARY KEY,

    solicitacao_id INTEGER NOT NULL
        REFERENCES solicitacao(id),

    item_id INTEGER NOT NULL REFERENCES item(id),

    UNIQUE (solicitacao_id, item_id)
);

-- ==========================================
-- EMPRÉSTIMOS
-- ==========================================

CREATE TABLE emprestimo (
    id SERIAL PRIMARY KEY,

    solicitacao_id INTEGER NOT NULL UNIQUE
        REFERENCES solicitacao(id),

    registrado_por INTEGER NOT NULL
        REFERENCES usuario(id),

    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- ITENS DOS EMPRÉSTIMOS
-- ==========================================

CREATE TABLE item_emprestimo (
    id SERIAL PRIMARY KEY,

    emprestimo_id INTEGER NOT NULL
        REFERENCES emprestimo(id),

    item_id INTEGER NOT NULL REFERENCES item(id),

    data_retirada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data_devolucao TIMESTAMPTZ,

    devolvido BOOLEAN NOT NULL DEFAULT FALSE,

    devolucao_registrada_por INTEGER
        REFERENCES usuario(id),

    observacao_devolucao TEXT,

    UNIQUE (emprestimo_id, item_id),

    CHECK (
        (devolvido = FALSE AND data_devolucao IS NULL)
        OR
        (devolvido = TRUE AND data_devolucao IS NOT NULL)
    )
);

CREATE UNIQUE INDEX idx_item_emprestimo_ativo
ON item_emprestimo (item_id)
WHERE devolvido = FALSE;

-- ==========================================
-- LISTA DE INTERESSE
-- ==========================================

CREATE TABLE lista_interesse (
    id SERIAL PRIMARY KEY,

    usuario_id INTEGER NOT NULL REFERENCES usuario(id),
    item_id INTEGER NOT NULL REFERENCES item(id),

    ativo BOOLEAN NOT NULL DEFAULT TRUE,

    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notificado_em TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_lista_interesse_ativa
ON lista_interesse (usuario_id, item_id)
WHERE ativo = TRUE;

-- ==========================================
-- NOTIFICAÇÕES
-- ==========================================

CREATE TABLE notificacao (
    id SERIAL PRIMARY KEY,

    usuario_id INTEGER NOT NULL REFERENCES usuario(id),

    solicitacao_id INTEGER REFERENCES solicitacao(id),
    item_id INTEGER REFERENCES item(id),

    titulo VARCHAR(150) NOT NULL,
    mensagem TEXT NOT NULL,

    lida BOOLEAN NOT NULL DEFAULT FALSE,

    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    lido_em TIMESTAMPTZ
);

-- ==========================================
-- ÍNDICES PARA CONSULTAS
-- ==========================================

CREATE INDEX idx_item_status
ON item(status);

CREATE INDEX idx_solicitacao_aluno
ON solicitacao(aluno_id);

CREATE INDEX idx_solicitacao_professor
ON solicitacao(professor_id);

CREATE INDEX idx_solicitacao_status
ON solicitacao(status);

CREATE INDEX idx_notificacao_usuario
ON notificacao(usuario_id, lida);

COMMIT;