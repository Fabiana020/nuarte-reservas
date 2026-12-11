
const pool = require('../config/database');

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function idValido(id) {
    return Number.isInteger(id)
        && id > 0
        && id <= 2147483647;
}

async function possuiPermissaoNuarte(
    client,
    usuarioId,
    campusId
) {

    const resultado = await client.query(`
        SELECT v.id

        FROM vinculo_nuarte v

        JOIN usuario u
            ON u.id = v.usuario_id

        WHERE v.usuario_id = $1
        AND v.campus_id = $2
        AND u.campus_id = $2
        AND v.ativo = TRUE
        AND u.ativo = TRUE

        AND v.papel IN (
            'BOLSISTA',
            'RESPONSAVEL'
        )

        FOR SHARE OF v, u

    `, [usuarioId, campusId]);

    return resultado.rowCount > 0;
}

async function rollbackSeguro(client) {
    if (client) {
        try {
            await client.query('ROLLBACK');
        } catch (erro) {
            console.error(erro);
        }
    }
}

// ==========================================
// REGISTRAR RETIRADA
// ==========================================

async function registrarRetirada(req, res) {

    const usuarioId = req.usuario.id;

    const {
        solicitacaoId
    } = req.body;

    if (
        !idValido(solicitacaoId) ||
        !idValido(usuarioId)
    ) {
        return res.status(400).json({
            mensagem: 'ID inválido.'
        });
    }

    let client;

    try {

        client = await pool.connect();

        await client.query('BEGIN');

        // Buscar e bloquear a solicitação

        const resultadoSolicitacao = await client.query(`
            SELECT
                s.id,
                s.campus_id,
                s.status

            FROM solicitacao s

            JOIN campus c
                ON c.id = s.campus_id

            WHERE s.id = $1
            AND c.sigla = 'PAR'

            FOR UPDATE OF s

        `, [solicitacaoId]);

        if (resultadoSolicitacao.rowCount === 0) {

            await client.query('ROLLBACK');

            return res.status(404).json({
                mensagem: 'Solicitação não encontrada.'
            });
        }

        const solicitacao =
            resultadoSolicitacao.rows[0];

        // Verificar permissão

        const permitido = await possuiPermissaoNuarte(
            client,
            usuarioId,
            solicitacao.campus_id
        );

        if (!permitido) {

            await client.query('ROLLBACK');

            return res.status(403).json({
                mensagem: 'Usuário sem permissão.'
            });
        }

        // Somente solicitações aprovadas

        if (solicitacao.status !== 'APROVADA') {

            await client.query('ROLLBACK');

            return res.status(409).json({
                mensagem:
                    'A solicitação não está aprovada para retirada.'
            });
        }

        // Verificar empréstimo existente

        const existente = await client.query(`
            SELECT id
            FROM emprestimo
            WHERE solicitacao_id = $1

        `, [solicitacaoId]);

        if (existente.rowCount > 0) {

            await client.query('ROLLBACK');

            return res.status(409).json({
                mensagem:
                    'Já existe um empréstimo para esta solicitação.'
            });
        }

        // Buscar e bloquear os itens

        const resultadoItens = await client.query(`
            SELECT
                i.id,
                i.nome,
                i.status,
                i.ativo,
                i.campus_id

            FROM item_solicitacao si

            JOIN item i
                ON i.id = si.item_id

            WHERE si.solicitacao_id = $1

            ORDER BY i.id

            FOR UPDATE OF i

        `, [solicitacaoId]);

        const itens = resultadoItens.rows;

        if (itens.length === 0) {

            await client.query('ROLLBACK');

            return res.status(409).json({
                mensagem: 'Solicitação sem itens.'
            });
        }

        // Todos os itens devem estar reservados

        const invalidos = itens.filter(item =>
            item.status !== 'RESERVADO' ||
            !item.ativo ||
            item.campus_id !== solicitacao.campus_id
        );

        if (invalidos.length > 0) {

            await client.query('ROLLBACK');

            return res.status(409).json({
                mensagem:
                    'Um ou mais itens não estão aptos para retirada.',

                itensInvalidos: invalidos
            });
        }

        // Criar empréstimo

        const resultadoEmprestimo = await client.query(`
            INSERT INTO emprestimo (
                solicitacao_id,
                registrado_por
            )

            VALUES ($1, $2)

            RETURNING *

        `, [
            solicitacaoId,
            usuarioId
        ]);

        const emprestimo =
            resultadoEmprestimo.rows[0];

        // Registrar os itens emprestados

        for (const item of itens) {

            await client.query(`
                INSERT INTO item_emprestimo (
                    emprestimo_id,
                    item_id
                )

                VALUES ($1, $2)

            `, [
                emprestimo.id,
                item.id
            ]);
        }

        // Atualizar status dos itens

        const idsItens = itens.map(item => item.id);

        await client.query(`
            UPDATE item

            SET
                status = 'EMPRESTADO',
                atualizado_em = NOW()

            WHERE id = ANY($1::integer[])

        `, [idsItens]);

        // Atualizar solicitação

        await client.query(`
            UPDATE solicitacao

            SET status = 'EMPRESTADA'

            WHERE id = $1

        `, [solicitacaoId]);

        await client.query('COMMIT');

        res.status(201).json({
            mensagem: 'Retirada registrada com sucesso.',
            emprestimo
        });

    } catch (erro) {

        await rollbackSeguro(client);

        console.error(erro);

        if (erro.code === '23505') {
            return res.status(409).json({
                mensagem:
                    'Já existe um empréstimo conflitante.'
            });
        }

        res.status(500).json({
            mensagem: 'Erro ao registrar retirada.'
        });

    } finally {

        if (client) {
            client.release();
        }
    }
}

// ==========================================
// LISTAR EMPRÉSTIMOS
// ==========================================

async function listar(req, res) {

    try {

        const resultado = await pool.query(`
            SELECT
                e.id,

                e.solicitacao_id
                    AS "solicitacaoId",

                s.status,

                a.nome AS aluno,

                p.nome AS professor,

                r.nome AS "registradoPor",

                e.criado_em AS "dataCriacao",

                (
                    SELECT COALESCE(
                        json_agg(
                            json_build_object(

                                'id', ie.id,

                                'item', json_build_object(
                                    'id', i.id,
                                    'nome', i.nome,
                                    'descricao', i.descricao,
                                    'categoria', cat.nome,
                                    'status', i.status,

                                    'imagem', COALESCE(
                                        f.url,
                                        'https://placehold.co/400x500'
                                    )
                                ),

                                'dataRetirada',
                                    ie.data_retirada,

                                'dataDevolucao',
                                    ie.data_devolucao,

                                'devolvido',
                                    ie.devolvido,

                                'observacaoDevolucao',
                                    ie.observacao_devolucao,

                                'devolucaoRegistradaPor',
                                    d.nome
                            )

                            ORDER BY ie.id
                        ),

                        '[]'::json
                    )

                    FROM item_emprestimo ie

                    JOIN item i
                        ON i.id = ie.item_id

                    JOIN categoria cat
                        ON cat.id = i.categoria_id

                    LEFT JOIN foto_item f
                        ON f.item_id = i.id
                        AND f.principal = TRUE

                    LEFT JOIN usuario d
                        ON d.id = ie.devolucao_registrada_por

                    WHERE ie.emprestimo_id = e.id

                ) AS itens

            FROM emprestimo e

            JOIN solicitacao s
                ON s.id = e.solicitacao_id

            JOIN usuario a
                ON a.id = s.aluno_id

            JOIN usuario p
                ON p.id = s.professor_id

            JOIN usuario r
                ON r.id = e.registrado_por

            JOIN campus c
                ON c.id = s.campus_id

            WHERE c.sigla = 'PAR'

            ORDER BY e.criado_em DESC
        `);

        res.json(resultado.rows);

    } catch (erro) {

        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao listar empréstimos.'
        });
    }
}

// ==========================================
// REGISTRAR DEVOLUÇÃO INDIVIDUAL
// ==========================================

async function devolverItem(req, res) {

    const emprestimoId =
        Number(req.params.emprestimoId);

    const itemId =
        Number(req.params.itemId);

    const usuarioId = req.usuario.id;

    const {
        observacao
    } = req.body;

    if (
        !idValido(emprestimoId) ||
        !idValido(itemId) ||
        !idValido(usuarioId)
    ) {
        return res.status(400).json({
            mensagem: 'ID inválido.'
        });
    }

    if (
        observacao !== undefined &&
        observacao !== null &&
        typeof observacao !== 'string'
    ) {
        return res.status(400).json({
            mensagem: 'Observação inválida.'
        });
    }

    const observacaoTratada =
        observacao?.trim() || null;

    let client;

    try {

        client = await pool.connect();

        await client.query('BEGIN');

        // Buscar empréstimo e bloquear solicitação

        const resultadoEmprestimo = await client.query(`
            SELECT
                e.id,
                e.solicitacao_id,
                s.campus_id,
                s.status

            FROM emprestimo e

            JOIN solicitacao s
                ON s.id = e.solicitacao_id

            JOIN campus c
                ON c.id = s.campus_id

            WHERE e.id = $1
            AND c.sigla = 'PAR'

            FOR UPDATE OF s

        `, [emprestimoId]);

        if (resultadoEmprestimo.rowCount === 0) {

            await client.query('ROLLBACK');

            return res.status(404).json({
                mensagem: 'Empréstimo não encontrado.'
            });
        }

        const emprestimo =
            resultadoEmprestimo.rows[0];

        // Verificar permissão

        const permitido = await possuiPermissaoNuarte(
            client,
            usuarioId,
            emprestimo.campus_id
        );

        if (!permitido) {

            await client.query('ROLLBACK');

            return res.status(403).json({
                mensagem: 'Usuário sem permissão.'
            });
        }

        // Verificar status da solicitação

        if (emprestimo.status !== 'EMPRESTADA') {

            await client.query('ROLLBACK');

            return res.status(409).json({
                mensagem: 'Empréstimo não está ativo.'
            });
        }

        // Buscar item dentro do empréstimo

        const resultadoItem = await client.query(`
            SELECT
                ie.id,
                ie.devolvido,
                i.status,
                i.campus_id

            FROM item_emprestimo ie

            JOIN item i
                ON i.id = ie.item_id

            WHERE ie.emprestimo_id = $1
            AND ie.item_id = $2

            FOR UPDATE OF ie, i

        `, [
            emprestimoId,
            itemId
        ]);

        if (resultadoItem.rowCount === 0) {

            await client.query('ROLLBACK');

            return res.status(404).json({
                mensagem:
                    'Item não encontrado neste empréstimo.'
            });
        }

        const itemEmprestimo =
            resultadoItem.rows[0];

        // Impedir devolução duplicada

        if (itemEmprestimo.devolvido) {

            await client.query('ROLLBACK');

            return res.status(409).json({
                mensagem: 'Este item já foi devolvido.'
            });
        }

        if (
            itemEmprestimo.status !== 'EMPRESTADO' ||
            itemEmprestimo.campus_id !== emprestimo.campus_id
        ) {

            await client.query('ROLLBACK');

            return res.status(409).json({
                mensagem:
                    'O item possui um status incompatível.'
            });
        }

        // Registrar devolução

        await client.query(`
            UPDATE item_emprestimo

            SET
                devolvido = TRUE,

                data_devolucao = NOW(),

                devolucao_registrada_por = $1,

                observacao_devolucao = $2

            WHERE id = $3

        `, [
            usuarioId,
            observacaoTratada,
            itemEmprestimo.id
        ]);

        // Liberar item no catálogo

        await client.query(`
            UPDATE item

            SET
                status = 'DISPONIVEL',
                atualizado_em = NOW()

            WHERE id = $1

        `, [itemId]);

        // Verificar itens pendentes

        const resultadoPendentes = await client.query(`
            SELECT COUNT(*)::integer AS total

            FROM item_emprestimo

            WHERE emprestimo_id = $1
            AND devolvido = FALSE

        `, [emprestimoId]);

        const pendentes =
            resultadoPendentes.rows[0].total;

        // Finalizar somente se todos foram devolvidos

        const finalizado = pendentes === 0;

        if (finalizado) {

            await client.query(`
                UPDATE solicitacao

                SET
                    status = 'FINALIZADA',
                    data_finalizacao = NOW()

                WHERE id = $1

            `, [emprestimo.solicitacao_id]);
        }

        await client.query('COMMIT');

        res.json({
            mensagem: finalizado
                ? 'Item devolvido e empréstimo finalizado.'
                : 'Item devolvido com sucesso.',

            emprestimoId,

            itemId,

            itensPendentes: pendentes,

            finalizado
        });

    } catch (erro) {

        await rollbackSeguro(client);

        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao registrar devolução.'
        });

    } finally {

        if (client) {
            client.release();
        }
    }
}

// ==========================================
// EXPORTAÇÕES
// ==========================================

module.exports = {
    registrarRetirada,
    listar,
    devolverItem
};
