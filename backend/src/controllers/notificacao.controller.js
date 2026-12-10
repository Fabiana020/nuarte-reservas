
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
    operacao
) {

    let client;

    try {

        if (!idValido(usuarioId)) {

            falhar(400, 'Usuário inválido.');
        }

        client = await pool.connect();

        await client.query('BEGIN');

        const usuario = await client.query(`
            SELECT u.id

            FROM usuario u

            JOIN campus c
                ON c.id = u.campus_id

            WHERE u.id = $1

              AND u.ativo = TRUE

              AND c.sigla = 'PAR'

            FOR SHARE OF u
        `, [usuarioId]);

        if (usuario.rowCount === 0) {

            falhar(
                403,
                'Usuário ativo não encontrado.'
            );
        }

        const resultado = await operacao(client);

        await client.query('COMMIT');

        return res.json(resultado);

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

        console.error(erro);

        return res.status(500).json({

            mensagem:
                'Erro ao gerenciar notificações.'
        });

    } finally {

        if (client) {
            client.release();
        }
    }
}

// ==========================================
// LISTAR NOTIFICAÇÕES
// ==========================================

async function listar(req, res) {

    const usuarioId = Number(
        req.query.usuarioId
    );

    return executar(
        res,
        usuarioId,
        async (client) => {

            const resultado = await client.query(`
                SELECT

                    n.id,

                    n.solicitacao_id AS "solicitacaoId",

                    n.item_id AS "itemId",

                    n.titulo,

                    n.mensagem,

                    n.lida,

                    n.criado_em AS "criadoEm",

                    n.lido_em AS "lidoEm",

                    COALESCE(
                        i.ativo,
                        FALSE
                    ) AS "itemAtivo"

                FROM notificacao n

                LEFT JOIN item i
                    ON i.id = n.item_id

                WHERE n.usuario_id = $1

                ORDER BY

                    n.criado_em DESC,

                    n.id DESC
            `, [usuarioId]);

            return resultado.rows;
        }
    );
}

// ==========================================
// CONTAR NÃO LIDAS
// ==========================================

async function contarNaoLidas(req, res) {

    const usuarioId = Number(
        req.query.usuarioId
    );

    return executar(
        res,
        usuarioId,
        async (client) => {

            const resultado = await client.query(`
                SELECT COUNT(*)::INTEGER AS total

                FROM notificacao

                WHERE usuario_id = $1

                  AND lida = FALSE
            `, [usuarioId]);

            return resultado.rows[0];
        }
    );
}

// ==========================================
// MARCAR UMA COMO LIDA
// ==========================================

async function marcarComoLida(req, res) {

    const notificacaoId = Number(
        req.params.id
    );

    const {
        usuarioId
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        async (client) => {

            if (!idValido(notificacaoId)) {

                falhar(
                    400,
                    'Notificação inválida.'
                );
            }

            const resultado = await client.query(`
                UPDATE notificacao

                SET

                    lida = TRUE,

                    lido_em = COALESCE(
                        lido_em,
                        NOW()
                    )

                WHERE id = $1

                  AND usuario_id = $2

                RETURNING

                    id,

                    lida,

                    lido_em AS "lidoEm"
            `, [
                notificacaoId,
                usuarioId
            ]);

            if (resultado.rowCount === 0) {

                falhar(
                    404,
                    'Notificação não encontrada.'
                );
            }

            return {

                mensagem:
                    'Notificação marcada como lida.',

                notificacao: resultado.rows[0]
            };
        }
    );
}

// ==========================================
// MARCAR TODAS COMO LIDAS
// ==========================================

async function marcarTodasComoLidas(req, res) {

    const {
        usuarioId
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        async (client) => {

            const resultado = await client.query(`
                UPDATE notificacao

                SET

                    lida = TRUE,

                    lido_em = NOW()

                WHERE usuario_id = $1

                  AND lida = FALSE
            `, [usuarioId]);

            return {

                mensagem:
                    'Todas as notificações foram marcadas como lidas.',

                total: resultado.rowCount
            };
        }
    );
}

module.exports = {

    listar,

    contarNaoLidas,

    marcarComoLida,

    marcarTodasComoLidas
};
