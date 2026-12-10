
const pool = require('../config/database');

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function idValido(id) {

    return Number.isInteger(id) &&
        id > 0 &&
        id <= 2147483647;
}

function falhar(status, mensagem) {

    const erro = new Error(mensagem);

    erro.status = status;

    throw erro;
}

// ==========================================
// VERIFICAR RESPONSÁVEL
// ==========================================

async function verificarResponsavel(
    client,
    responsavelId
) {

    if (!idValido(responsavelId)) {

        falhar(400, 'Usuário inválido.');
    }

    const resultado = await client.query(`
        SELECT c.id AS campus_id

        FROM vinculo_nuarte v

        JOIN usuario u
            ON u.id = v.usuario_id

        JOIN campus c
            ON c.id = v.campus_id

        WHERE v.usuario_id = $1

          AND v.papel = 'RESPONSAVEL'

          AND v.ativo = TRUE

          AND u.ativo = TRUE

          AND u.campus_id = c.id

          AND c.sigla = 'PAR'

        FOR SHARE OF v, u
    `, [responsavelId]);

    if (resultado.rowCount === 0) {

        falhar(
            403,
            'Somente o responsável pelo NUARTE pode realizar esta operação.'
        );
    }

    return resultado.rows[0].campus_id;
}

// ==========================================
// EXECUTAR TRANSAÇÃO
// ==========================================

async function executar(
    res,
    responsavelId,
    operacao,
    statusSucesso = 200
) {

    let client;

    try {

        client = await pool.connect();

        await client.query('BEGIN');

        const campusId =
            await verificarResponsavel(
                client,
                responsavelId
            );

        const resultado = await operacao(
            client,
            campusId
        );

        await client.query('COMMIT');

        return res.status(statusSucesso)
            .json(resultado);

    } catch (erro) {

        if (client) {

            await client.query('ROLLBACK')
                .catch(console.error);
        }

        if (erro.status) {

            return res.status(erro.status).json({
                mensagem: erro.message
            });
        }

        if (erro.code === '23505') {

            return res.status(409).json({
                mensagem:
                    'O usuário já possui um vínculo ativo com o NUARTE.'
            });
        }

        console.error(erro);

        return res.status(500).json({
            mensagem:
                'Erro ao gerenciar bolsistas.'
        });

    } finally {

        if (client) {
            client.release();
        }
    }
}

// ==========================================
// LISTAR BOLSISTAS E HISTÓRICO
// ==========================================

async function listar(req, res) {

    const responsavelId = Number(
        req.query.usuarioId
    );

    return executar(
        res,
        responsavelId,
        async (client, campusId) => {

            const resultado = await client.query(`
                SELECT

                    v.id,

                    u.id AS "usuarioId",

                    u.nome,

                    u.matricula,

                    u.email,

                    v.ativo,

                    u.ativo AS "usuarioAtivo",

                    v.adicionado_em AS "adicionadoEm",

                    a.nome AS "adicionadoPor",

                    v.encerrado_em AS "encerradoEm",

                    e.nome AS "encerradoPor"

                FROM vinculo_nuarte v

                JOIN usuario u
                    ON u.id = v.usuario_id

                LEFT JOIN usuario a
                    ON a.id = v.adicionado_por

                LEFT JOIN usuario e
                    ON e.id = v.encerrado_por

                WHERE v.campus_id = $1

                  AND v.papel = 'BOLSISTA'

                ORDER BY

                    v.ativo DESC,

                    v.adicionado_em DESC,

                    v.id DESC
            `, [campusId]);

            return resultado.rows;
        }
    );
}

// ==========================================
// LISTAR ALUNOS ELEGÍVEIS
// ==========================================

async function listarElegiveis(req, res) {

    const responsavelId = Number(
        req.query.usuarioId
    );

    return executar(
        res,
        responsavelId,
        async (client, campusId) => {

            const resultado = await client.query(`
                SELECT

                    u.id,

                    u.nome,

                    u.matricula

                FROM usuario u

                WHERE u.campus_id = $1

                  AND u.tipo = 'ALUNO'

                  AND u.ativo = TRUE

                  AND NOT EXISTS (

                      SELECT 1

                      FROM vinculo_nuarte v

                      WHERE v.usuario_id = u.id

                        AND v.campus_id = $1

                        AND v.ativo = TRUE
                  )

                ORDER BY u.nome
            `, [campusId]);

            return resultado.rows;
        }
    );
}

// ==========================================
// ADICIONAR BOLSISTA
// ==========================================

async function adicionar(req, res) {

    const {
        usuarioId,
        alunoId
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        async (client, campusId) => {

            if (!idValido(alunoId)) {

                falhar(400, 'Aluno inválido.');
            }

            const aluno = await client.query(`
                SELECT id

                FROM usuario

                WHERE id = $1

                  AND campus_id = $2

                  AND tipo = 'ALUNO'

                  AND ativo = TRUE

                FOR UPDATE
            `, [
                alunoId,
                campusId
            ]);

            if (aluno.rowCount === 0) {

                falhar(
                    404,
                    'Aluno ativo não encontrado neste campus.'
                );
            }

            const existente = await client.query(`
                SELECT id

                FROM vinculo_nuarte

                WHERE usuario_id = $1

                  AND campus_id = $2

                  AND ativo = TRUE
            `, [
                alunoId,
                campusId
            ]);

            if (existente.rowCount > 0) {

                falhar(
                    409,
                    'O aluno já possui um vínculo ativo com o NUARTE.'
                );
            }

            const resultado = await client.query(`
                INSERT INTO vinculo_nuarte (

                    usuario_id,

                    campus_id,

                    papel,

                    ativo,

                    adicionado_por

                )

                VALUES (

                    $1,

                    $2,

                    'BOLSISTA',

                    TRUE,

                    $3
                )

                RETURNING *
            `, [
                alunoId,
                campusId,
                usuarioId
            ]);

            return {

                mensagem:
                    'Bolsista adicionado com sucesso!',

                vinculo: resultado.rows[0]
            };
        },
        201
    );
}

// ==========================================
// ENCERRAR VÍNCULO
// ==========================================

async function encerrar(req, res) {

    const vinculoId = Number(req.params.id);

    const {
        usuarioId
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        async (client, campusId) => {

            if (!idValido(vinculoId)) {

                falhar(400, 'Vínculo inválido.');
            }

            const resultado = await client.query(`
                SELECT id, ativo

                FROM vinculo_nuarte

                WHERE id = $1

                  AND campus_id = $2

                  AND papel = 'BOLSISTA'

                FOR UPDATE
            `, [
                vinculoId,
                campusId
            ]);

            if (resultado.rowCount === 0) {

                falhar(
                    404,
                    'Vínculo de bolsista não encontrado.'
                );
            }

            if (!resultado.rows[0].ativo) {

                falhar(
                    409,
                    'Este vínculo já foi encerrado.'
                );
            }

            await client.query(`
                UPDATE vinculo_nuarte

                SET

                    ativo = FALSE,

                    encerrado_por = $1,

                    encerrado_em = NOW()

                WHERE id = $2
            `, [
                usuarioId,
                vinculoId
            ]);

            return {

                mensagem:
                    'Vínculo encerrado com sucesso!'
            };
        }
    );
}

module.exports = {

    listar,

    listarElegiveis,

    adicionar,

    encerrar
};
