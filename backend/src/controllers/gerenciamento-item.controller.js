
const pool = require('../config/database');
const { excluirArquivoLocal } = require('../services/armazenamento.service');

// ==========================================
// VALIDAÇÃO DE IDENTIFICADORES
// ==========================================

function idValido(id) {

    return Number.isInteger(id) &&
        id > 0 &&
        id <= 2147483647;
}

// ==========================================
// TRATAMENTO DE ERROS
// ==========================================

function falhar(status, mensagem) {

    const erro = new Error(mensagem);

    erro.status = status;

    throw erro;
}

// ==========================================
// VERIFICAR PERMISSÃO
// ==========================================

async function verificarPermissao(client, usuarioId) {

    if (!idValido(usuarioId)) {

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

          AND v.ativo = TRUE

          AND u.ativo = TRUE

          AND u.campus_id = c.id

          AND v.papel IN (
              'BOLSISTA',
              'RESPONSAVEL'
          )

          AND c.sigla = 'PAR'

        FOR SHARE OF v, u
    `, [usuarioId]);

    if (resultado.rowCount === 0) {

        falhar(403, 'Usuário sem permissão.');
    }

    return resultado.rows[0].campus_id;
}

// ==========================================
// EXECUTAR OPERAÇÃO COM TRANSAÇÃO
// ==========================================


async function executar(
    res,
    usuarioId,
    operacao,
    statusSucesso = 200
) {

    let client;
    let commitRealizado = false;

    const arquivosParaExcluir = [];

    try {

        client = await pool.connect();

        await client.query('BEGIN');

        const campusId = await verificarPermissao(
            client,
            usuarioId
        );

        const resultado = await operacao(
            client,
            campusId,
            arquivosParaExcluir
        );

        await client.query('COMMIT');

        commitRealizado = true;

        for (const url of arquivosParaExcluir) {

            await excluirArquivoLocal(url)
                .catch(console.error);
        }

        return res.status(statusSucesso).json(
            resultado
        );

    } catch (erro) {

        if (client && !commitRealizado) {

            await client.query('ROLLBACK')
                .catch(console.error);
        }

        if (erro.status) {

            return res.status(erro.status).json({
                mensagem: erro.message
            });
        }

        if (erro.code === '23503') {

            return res.status(409).json({
                mensagem:
                    'O item possui registros associados.'
            });
        }

        console.error(erro);

        return res.status(500).json({
            mensagem:
                'Erro ao executar operação no catálogo.'
        });

    } finally {

        if (client) {
            client.release();
        }
    }
}

// ==========================================
// VALIDAR CATEGORIA ATIVA
// ==========================================

async function validarCategoria(
    client,
    categoriaId,
    campusId
) {

    if (!idValido(categoriaId)) {

        falhar(400, 'Categoria inválida.');
    }

    const resultado = await client.query(`
        SELECT id, ativo

        FROM categoria

        WHERE id = $1

          AND campus_id = $2

        FOR SHARE
    `, [
        categoriaId,
        campusId
    ]);

    if (resultado.rowCount === 0) {

        falhar(404, 'Categoria não encontrada.');
    }

    if (!resultado.rows[0].ativo) {

        falhar(409, 'A categoria está desativada.');
    }
}

// ==========================================
// BUSCAR E BLOQUEAR ITEM
// ==========================================

async function buscarItem(
    client,
    id,
    campusId
) {

    if (!idValido(id)) {

        falhar(400, 'Identificador inválido.');
    }

    const resultado = await client.query(`
        SELECT *

        FROM item

        WHERE id = $1

          AND campus_id = $2

        FOR UPDATE
    `, [
        id,
        campusId
    ]);

    if (resultado.rowCount === 0) {

        falhar(404, 'Item não encontrado.');
    }

    return resultado.rows[0];
}

// ==========================================
// VALIDAR DADOS DO ITEM
// ==========================================

function validarDados(nome, descricao) {

    if (
        typeof nome !== 'string' ||
        !nome.trim() ||
        nome.trim().length > 150
    ) {

        falhar(400, 'Informe um nome válido.');
    }

    if (
        typeof descricao !== 'string' ||
        !descricao.trim()
    ) {

        falhar(400, 'Informe uma descrição válida.');
    }
}

// ==========================================
// VERIFICAR SE O ITEM ESTÁ EM USO
// ==========================================

function verificarItemEmUso(item) {

    if (
        item.status === 'RESERVADO' ||
        item.status === 'EMPRESTADO'
    ) {

        falhar(
            409,
            'O item está reservado ou emprestado.'
        );
    }
}

// ==========================================
// LISTAR TODOS OS ITENS
// ==========================================

async function listar(req, res) {

    const usuarioId = req.usuario.id;

    return executar(
        res,
        usuarioId,
        async (client, campusId) => {

            const resultado = await client.query(`
                SELECT
                    i.id,
                    i.nome,
                    i.descricao,
                    i.categoria_id AS "categoriaId",
                    c.nome AS categoria,
                    i.status,
                    i.ativo,

                    COALESCE(
                        f.url,
                        'https://placehold.co/400x500'
                    ) AS imagem,

                    i.criado_em AS "criadoEm",

                    i.atualizado_em AS "atualizadoEm"

                FROM item i

                JOIN categoria c
                    ON c.id = i.categoria_id

                LEFT JOIN foto_item f
                    ON f.item_id = i.id
                    AND f.principal = TRUE

                WHERE i.campus_id = $1

                ORDER BY i.nome
            `, [campusId]);

            return resultado.rows;
        }
    );
}

// ==========================================
// CADASTRAR ITEM
// ==========================================

async function criar(req, res) {

    const usuarioId = req.usuario.id;

    const {
        categoriaId,
        nome,
        descricao
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        async (client, campusId) => {

            validarDados(nome, descricao);

            await validarCategoria(
                client,
                categoriaId,
                campusId
            );

            const resultado = await client.query(`
                INSERT INTO item (
                    campus_id,
                    categoria_id,
                    nome,
                    descricao,
                    status,
                    ativo,
                    criado_por
                )

                VALUES (
                    $1,
                    $2,
                    $3,
                    $4,
                    'DISPONIVEL',
                    TRUE,
                    $5
                )

                RETURNING *
            `, [
                campusId,
                categoriaId,
                nome.trim(),
                descricao.trim(),
                usuarioId
            ]);

            return {
                mensagem:
                    'Item cadastrado com sucesso!',

                item: resultado.rows[0]
            };
        },
        201
    );
}

// ==========================================
// EDITAR ITEM
// ==========================================

async function editar(req, res) {

    const id = Number(req.params.id);

    const usuarioId = req.usuario.id;

    const {
        categoriaId,
        nome,
        descricao
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        async (client, campusId) => {

            validarDados(nome, descricao);

            await buscarItem(
                client,
                id,
                campusId
            );

            await validarCategoria(
                client,
                categoriaId,
                campusId
            );

            const resultado = await client.query(`
                UPDATE item

                SET
                    nome = $1,
                    descricao = $2,
                    categoria_id = $3,
                    atualizado_em = NOW()

                WHERE id = $4

                  AND campus_id = $5

                RETURNING *
            `, [
                nome.trim(),
                descricao.trim(),
                categoriaId,
                id,
                campusId
            ]);

            return {
                mensagem:
                    'Item atualizado com sucesso!',

                item: resultado.rows[0]
            };
        }
    );
}

// ==========================================
// ALTERAR STATUS DE MANUTENÇÃO
// ==========================================

async function alterarStatus(req, res) {

    const id = Number(req.params.id);

    const usuarioId = req.usuario.id;
    
    const {
        status
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        async (client, campusId) => {

            if (
                ![
                    'DISPONIVEL',
                    'MANUTENCAO'
                ].includes(status)
            ) {

                falhar(
                    400,
                    'Status não permitido.'
                );
            }

            const item = await buscarItem(
                client,
                id,
                campusId
            );

            verificarItemEmUso(item);

            if (!item.ativo) {

                falhar(
                    409,
                    'O item está desativado.'
                );
            }

            const resultado = await client.query(`
                UPDATE item

                SET
                    status = $1,
                    atualizado_em = NOW()

                WHERE id = $2

                RETURNING *
            `, [
                status,
                id
            ]);

            return {
                mensagem:
                    'Status atualizado com sucesso!',

                item: resultado.rows[0]
            };
        }
    );
}

// ==========================================
// ATIVAR OU DESATIVAR ITEM
// ==========================================

async function alterarSituacao(req, res) {

    const id = Number(req.params.id);

    const usuarioId = req.usuario.id;

    const {
        ativo
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        async (client, campusId) => {

            if (typeof ativo !== 'boolean') {

                falhar(
                    400,
                    'Situação inválida.'
                );
            }

            const item = await buscarItem(
                client,
                id,
                campusId
            );

            verificarItemEmUso(item);

            if (ativo) {

                await validarCategoria(
                    client,
                    item.categoria_id,
                    campusId
                );
            }

            const resultado = await client.query(`
                UPDATE item

                SET
                    ativo = $1,
                    atualizado_em = NOW()

                WHERE id = $2

                RETURNING *
            `, [
                ativo,
                id
            ]);

            return {

                mensagem: ativo
                    ? 'Item ativado com sucesso!'
                    : 'Item desativado com sucesso!',

                item: resultado.rows[0]
            };
        }
    );
}

// ==========================================
// EXCLUIR ITEM PERMANENTEMENTE
// ==========================================


async function excluir(req, res) {

    const id = Number(req.params.id);

    const usuarioId = req.usuario.id;

    return executar(
        res,
        usuarioId,
        async (
            client,
            campusId,
            arquivosParaExcluir
        ) => {

            const item = await buscarItem(
                client,
                id,
                campusId
            );

            verificarItemEmUso(item);

            const historico = await client.query(`
                SELECT (

                    EXISTS (
                        SELECT 1
                        FROM item_solicitacao
                        WHERE item_id = $1
                    )

                    OR EXISTS (
                        SELECT 1
                        FROM item_emprestimo
                        WHERE item_id = $1
                    )

                    OR EXISTS (
                        SELECT 1
                        FROM lista_interesse
                        WHERE item_id = $1
                    )

                    OR EXISTS (
                        SELECT 1
                        FROM notificacao
                        WHERE item_id = $1
                    )

                ) AS possui_historico
            `, [id]);

            if (
                historico.rows[0].possui_historico
            ) {

                falhar(
                    409,
                    'O item possui histórico. ' +
                    'Desative-o em vez de excluí-lo.'
                );
            }

            const fotos = await client.query(`
                SELECT url

                FROM foto_item

                WHERE item_id = $1
            `, [id]);

            for (const foto of fotos.rows) {

                arquivosParaExcluir.push(
                    foto.url
                );
            }

            await client.query(`
                DELETE FROM item

                WHERE id = $1

                  AND campus_id = $2
            `, [
                id,
                campusId
            ]);

            return {
                mensagem:
                    'Item excluído com sucesso!'
            };
        }
    );
}

// ==========================================
// EXPORTAR FUNÇÕES
// ==========================================

module.exports = {
    listar,
    criar,
    editar,
    alterarStatus,
    alterarSituacao,
    excluir
};
