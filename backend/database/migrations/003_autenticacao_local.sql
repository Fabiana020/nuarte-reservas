
BEGIN;

CREATE TABLE IF NOT EXISTS credencial_local (

    usuario_id INTEGER PRIMARY KEY
        REFERENCES usuario(id)
        ON DELETE CASCADE,

    senha_hash TEXT NOT NULL,

    ativo BOOLEAN NOT NULL DEFAULT TRUE,

    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()

);

COMMIT;
