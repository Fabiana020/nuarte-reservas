
const pool = require('../config/database');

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

async function executar(
    res,
    usuarioId,
    operacao,
    statusSucesso = 200
) {

    let client;

    try {

        if (!idValido(usuarioId)) {

            falhar(400, 'Usuário inválido.');
        }

        client = await pool.connect();

        await client.query('BEGIN');

        const usuario = await client.query(`
            SELECT u.id, u.campus_id

            FROM usuario u

            JOIN campus c
                ON c.id = u.campus_id

            WHERE u.id = $1

              AND u.ativo = TRUE

              AND u.tipo = 'ALUNO'

              AND c.sigla = 'PAR'
        `, [usuarioId]);

        if (usuario.rowCount === 0) {

            falhar(
                403,
                'Aluno ativo não encontrado.'
            );
        }

        const resultado = await operacao(
            client,
            usuario.rows[0].campus_id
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
                    'Você já possui interesse ativo neste item.'
            });
        }

        console.error(erro);

        return res.status(500).json({
            mensagem:
                'Erro ao gerenciar lista de interesse.'
        });

    } finally {

        if (client) {
            client.release();
        }
    }
}

// ==========================================
// LISTAR INTERESSES
// ==========================================

async function listar(req, res) {

    const usuarioId = Number(
        req.query.usuarioId
    );

    return executar(
        res,
        usuarioId,
        async (client, campusId) => {

            const resultado = await client.query(`
                SELECT

                    li.id,

                    li.ativo,

                    li.criado_em AS "criadoEm",

                    li.notificado_em AS "notificadoEm",

                    i.ativo AS "itemAtivo",

                    json_build_object(

                        'id', i.id,

                        'nome', i.nome,

                        'descricao', i.descricao,

                        'categoria', c.nome,

                        'status', i.status,

                        'imagem', COALESCE(
                            f.url,
                            'https://placehold.co/400x500'
                        )

                    ) AS item

                FROM lista_interesse li

                JOIN item i
                    ON i.id = li.item_id

                JOIN categoria c
                    ON c.id = i.categoria_id

                LEFT JOIN foto_item f
                    ON f.item_id = i.id
                    AND f.principal = TRUE

                WHERE li.usuario_id = $1

                  AND i.campus_id = $2

                ORDER BY

                    li.ativo DESC,

                    li.criado_em DESC,

                    li.id DESC
            `, [
                usuarioId,
                campusId
            ]);

            return resultado.rows;
        }
    );
}

// ==========================================
// REGISTRAR INTERESSE
// ==========================================

async function adicionar(req, res) {

    const {
        usuarioId,
        itemId
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        async (client, campusId) => {

            if (!idValido(itemId)) {

                falhar(400, 'Item inválido.');
            }

            const resultado = await client.query(`
                SELECT id, ativo, status

                FROM item

                WHERE id = $1

                  AND campus_id = $2

                FOR UPDATE
            `, [
                itemId,
                campusId
            ]);

            if (
                resultado.rowCount === 0 ||
                !resultado.rows[0].ativo
            ) {

                falhar(
                    404,
                    'Item não encontrado.'
                );
            }

            if (
                resultado.rows[0].status ===
                'DISPONIVEL'
            ) {

                falhar(
                    409,
                    'O item já está disponível para solicitação.'
                );
            }

            const interesse = await client.query(`
                INSERT INTO lista_interesse (

                    usuario_id,

                    item_id,

                    ativo

                )

                VALUES ($1, $2, TRUE)

                RETURNING *
            `, [
                usuarioId,
                itemId
            ]);

            return {

                mensagem:
                    'Interesse registrado com sucesso!',

                interesse: interesse.rows[0]
            };
        },
        201
    );
}

// ==========================================
// CANCELAR INTERESSE
// ==========================================

async function cancelar(req, res) {

    const interesseId = Number(
        req.params.id
    );

    const {
        usuarioId
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        async (client, campusId) => {

            if (!idValido(interesseId)) {

                falhar(
                    400,
                    'Interesse inválido.'
                );
            }

            const resultado = await client.query(`
                UPDATE lista_interesse li

                SET ativo = FALSE

                FROM item i

                WHERE li.id = $1

                  AND li.usuario_id = $2

                  AND li.ativo = TRUE

                  AND i.id = li.item_id

                  AND i.campus_id = $3

                RETURNING li.id
            `, [
                interesseId,
                usuarioId,
                campusId
            ]);

            if (resultado.rowCount === 0) {

                falhar(
                    404,
                    'Interesse ativo não encontrado.'
                );
            }

            return {

                mensagem:
                    'Interesse cancelado com sucesso!'
            };
        }
    );
}

module.exports = {

    listar,

    adicionar,

    cancelar
};
