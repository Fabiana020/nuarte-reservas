
const pool = require('../config/database');

// ==========================================
// VALIDAÇÃO DE IDENTIFICADORES
// ==========================================

function idValido(id) {

    return Number.isInteger(id) &&
        id > 0 &&
        id <= 2147483647;
}

// ==========================================
// VERIFICAR PERMISSÃO NO NUARTE
// ==========================================

async function verificarPermissao(client, usuarioId) {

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

          AND v.papel IN ('BOLSISTA', 'RESPONSAVEL')

          AND c.sigla = 'PAR'

        FOR SHARE OF v, u
    `, [usuarioId]);

    return resultado.rows[0] || null;
}

// ==========================================
// LISTAR CATEGORIAS ATIVAS
// ==========================================

async function listar(req, res) {

    try {

        const resultado = await pool.query(`
            SELECT
                ca.id,
                ca.nome,
                ca.descricao,
                ca.ativo

            FROM categoria ca

            JOIN campus c
                ON c.id = ca.campus_id

            WHERE c.sigla = 'PAR'

              AND ca.ativo = TRUE

            ORDER BY ca.nome
        `);

        return res.json(resultado.rows);

    } catch (erro) {

        console.error(erro);

        return res.status(500).json({
            mensagem: 'Erro ao listar categorias.'
        });
    }
}

// ==========================================
// LISTAR TODAS AS CATEGORIAS
// ==========================================

async function listarTodas(req, res) {

    const usuarioId = req.usuario.id;

    if (!idValido(usuarioId)) {

        return res.status(400).json({
            mensagem: 'Usuário inválido.'
        });
    }

    try {

        const resultado = await pool.query(`
            SELECT
                ca.id,
                ca.nome,
                ca.descricao,
                ca.ativo

            FROM categoria ca

            JOIN campus c
                ON c.id = ca.campus_id

            WHERE c.sigla = 'PAR'

              AND EXISTS (

                SELECT 1

                FROM vinculo_nuarte v

                JOIN usuario u
                    ON u.id = v.usuario_id

                WHERE v.usuario_id = $1

                  AND v.campus_id = ca.campus_id

                  AND u.campus_id = ca.campus_id

                  AND v.ativo = TRUE

                  AND u.ativo = TRUE

                  AND v.papel IN (
                    'BOLSISTA',
                    'RESPONSAVEL'
                  )
              )

            ORDER BY ca.nome
        `, [usuarioId]);

        // Verifica a permissão mesmo quando
        // não existem categorias cadastradas.

        const permissao = await pool.query(`
            SELECT 1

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
        `, [usuarioId]);

        if (permissao.rowCount === 0) {

            return res.status(403).json({
                mensagem: 'Usuário sem permissão.'
            });
        }

        return res.json(resultado.rows);

    } catch (erro) {

        console.error(erro);

        return res.status(500).json({
            mensagem: 'Erro ao listar categorias.'
        });
    }
}

// ==========================================
// CADASTRAR CATEGORIA
// ==========================================

async function criar(req, res) {

    const usuarioId = req.usuario.id;

    const {
        nome,
        descricao
    } = req.body;

    if (!idValido(usuarioId)) {

        return res.status(400).json({
            mensagem: 'Usuário inválido.'
        });
    }

    if (
        typeof nome !== 'string' ||
        !nome.trim() ||
        nome.trim().length > 100
    ) {

        return res.status(400).json({
            mensagem: 'Informe um nome válido para a categoria.'
        });
    }

    if (
        descricao != null &&
        typeof descricao !== 'string'
    ) {

        return res.status(400).json({
            mensagem: 'Descrição inválida.'
        });
    }

    let client;

    try {

        client = await pool.connect();

        await client.query('BEGIN');

        const permissao = await verificarPermissao(
            client,
            usuarioId
        );

        if (!permissao) {

            await client.query('ROLLBACK');

            return res.status(403).json({
                mensagem: 'Usuário sem permissão.'
            });
        }

        const resultado = await client.query(`
            INSERT INTO categoria (
                campus_id,
                nome,
                descricao
            )

            VALUES ($1, $2, $3)

            RETURNING
                id,
                nome,
                descricao,
                ativo
        `, [
            permissao.campus_id,
            nome.trim(),
            descricao?.trim() || null
        ]);

        await client.query('COMMIT');

        return res.status(201).json({
            mensagem: 'Categoria cadastrada com sucesso!',
            categoria: resultado.rows[0]
        });

    } catch (erro) {

        if (client) {
            await client.query('ROLLBACK').catch(console.error);
        }

        console.error(erro);

        if (erro.code === '23505') {

            return res.status(409).json({
                mensagem: 'Já existe uma categoria com esse nome.'
            });
        }

        return res.status(500).json({
            mensagem: 'Erro ao cadastrar categoria.'
        });

    } finally {

        if (client) {
            client.release();
        }
    }
}

// ==========================================
// EDITAR CATEGORIA
// ==========================================

async function editar(req, res) {

    const id = Number(req.params.id);

    const usuarioId = req.usuario.id;

    const {
        nome,
        descricao
    } = req.body;

    if (
        !idValido(id) ||
        !idValido(usuarioId)
    ) {

        return res.status(400).json({
            mensagem: 'Identificador inválido.'
        });
    }

    if (
        typeof nome !== 'string' ||
        !nome.trim() ||
        nome.trim().length > 100
    ) {

        return res.status(400).json({
            mensagem: 'Informe um nome válido.'
        });
    }

    if (
        descricao != null &&
        typeof descricao !== 'string'
    ) {

        return res.status(400).json({
            mensagem: 'Descrição inválida.'
        });
    }

    let client;

    try {

        client = await pool.connect();

        await client.query('BEGIN');

        const permissao = await verificarPermissao(
            client,
            usuarioId
        );

        if (!permissao) {

            await client.query('ROLLBACK');

            return res.status(403).json({
                mensagem: 'Usuário sem permissão.'
            });
        }

        const resultado = await client.query(`
            UPDATE categoria

            SET
                nome = $1,
                descricao = $2

            WHERE id = $3

              AND campus_id = $4

            RETURNING
                id,
                nome,
                descricao,
                ativo
        `, [
            nome.trim(),
            descricao?.trim() || null,
            id,
            permissao.campus_id
        ]);

        if (resultado.rowCount === 0) {

            await client.query('ROLLBACK');

            return res.status(404).json({
                mensagem: 'Categoria não encontrada.'
            });
        }

        await client.query('COMMIT');

        return res.json({
            mensagem: 'Categoria atualizada com sucesso!',
            categoria: resultado.rows[0]
        });

    } catch (erro) {

        if (client) {
            await client.query('ROLLBACK').catch(console.error);
        }

        console.error(erro);

        if (erro.code === '23505') {

            return res.status(409).json({
                mensagem: 'Já existe uma categoria com esse nome.'
            });
        }

        return res.status(500).json({
            mensagem: 'Erro ao atualizar categoria.'
        });

    } finally {

        if (client) {
            client.release();
        }
    }
}

// ==========================================
// ATIVAR OU DESATIVAR CATEGORIA
// ==========================================

async function alterarSituacao(req, res) {

    const id = Number(req.params.id);

    const usuarioId = req.usuario.id;

    const {
        ativo
    } = req.body;

    if (
        !idValido(id) ||
        !idValido(usuarioId) ||
        typeof ativo !== 'boolean'
    ) {

        return res.status(400).json({
            mensagem: 'Dados inválidos.'
        });
    }

    let client;

    try {

        client = await pool.connect();

        await client.query('BEGIN');

        const permissao = await verificarPermissao(
            client,
            usuarioId
        );

        if (!permissao) {

            await client.query('ROLLBACK');

            return res.status(403).json({
                mensagem: 'Usuário sem permissão.'
            });
        }

        const categoria = await client.query(`
            SELECT id, ativo

            FROM categoria

            WHERE id = $1

              AND campus_id = $2

            FOR UPDATE
        `, [
            id,
            permissao.campus_id
        ]);

        if (categoria.rowCount === 0) {

            await client.query('ROLLBACK');

            return res.status(404).json({
                mensagem: 'Categoria não encontrada.'
            });
        }

        // Impedir a desativação de categorias
        // que ainda possuem itens ativos.

        if (!ativo) {

            const itens = await client.query(`
                SELECT COUNT(*)::int AS total

                FROM item

                WHERE categoria_id = $1

                  AND ativo = TRUE
            `, [id]);

            if (itens.rows[0].total > 0) {

                await client.query('ROLLBACK');

                return res.status(409).json({
                    mensagem:
                        'Esta categoria possui itens ativos. ' +
                        'Transfira ou desative os itens primeiro.'
                });
            }
        }

        const resultado = await client.query(`
            UPDATE categoria

            SET ativo = $1

            WHERE id = $2

            RETURNING
                id,
                nome,
                descricao,
                ativo
        `, [
            ativo,
            id
        ]);

        await client.query('COMMIT');

        return res.json({
            mensagem: ativo
                ? 'Categoria ativada com sucesso!'
                : 'Categoria desativada com sucesso!',

            categoria: resultado.rows[0]
        });

    } catch (erro) {

        if (client) {
            await client.query('ROLLBACK').catch(console.error);
        }

        console.error(erro);

        return res.status(500).json({
            mensagem: 'Erro ao alterar situação da categoria.'
        });

    } finally {

        if (client) {
            client.release();
        }
    }
}

// ==========================================
// EXPORTAR FUNÇÕES
// ==========================================

module.exports = {
    listar,
    listarTodas,
    criar,
    editar,
    alterarSituacao
};
