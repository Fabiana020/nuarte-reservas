
const pool = require('../config/database');

function idValido(id) {
    return Number.isInteger(id)
        && id > 0
        && id <= 2147483647;
}

// ==========================================
// CRIAR SOLICITAÇÃO
// ==========================================

async function criar(req, res) {

    const alunoId = req.usuario.id;

    const {
        professorId,
        finalidade,
        itens
    } = req.body;

    if (
        !idValido(alunoId) ||
        !idValido(professorId) ||
        typeof finalidade !== 'string' ||
        !finalidade.trim() ||
        !Array.isArray(itens) ||
        itens.length === 0 ||
        !itens.every(idValido)
    ) {
        return res.status(400).json({
            mensagem: 'Dados da solicitação inválidos.'
        });
    }

    const idsItens = [...new Set(itens)];

    let client;

    try {

        client = await pool.connect();

        await client.query('BEGIN');

        const aluno = await client.query(`
            SELECT u.id, u.campus_id
            FROM usuario u
            JOIN campus c ON c.id = u.campus_id
            WHERE u.id = $1
            AND u.tipo = 'ALUNO'
            AND u.ativo = TRUE
            AND c.sigla = 'PAR'
        `, [alunoId]);

        if (aluno.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                mensagem: 'Aluno não encontrado.'
            });
        }

        const campusId = aluno.rows[0].campus_id;

        const professor = await client.query(`
            SELECT id
            FROM usuario
            WHERE id = $1
            AND campus_id = $2
            AND tipo = 'PROFESSOR'
            AND ativo = TRUE
        `, [professorId, campusId]);

        if (professor.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                mensagem: 'Professor não encontrado.'
            });
        }

        const itensDisponiveis = await client.query(`
            SELECT id
            FROM item
            WHERE id = ANY($1::integer[])
            AND campus_id = $2
            AND ativo = TRUE
            AND status = 'DISPONIVEL'
        `, [idsItens, campusId]);

        if (
            itensDisponiveis.rows.length !== idsItens.length
        ) {
            await client.query('ROLLBACK');

            return res.status(409).json({
                mensagem: 'Um ou mais itens estão indisponíveis.'
            });
        }

        const resultado = await client.query(`
            INSERT INTO solicitacao (
                campus_id,
                aluno_id,
                professor_id,
                finalidade
            )
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [
            campusId,
            alunoId,
            professorId,
            finalidade.trim()
        ]);

        const solicitacao = resultado.rows[0];

        for (const itemId of idsItens) {
            await client.query(`
                INSERT INTO item_solicitacao (
                    solicitacao_id,
                    item_id
                )
                VALUES ($1, $2)
            `, [solicitacao.id, itemId]);
        }

        await client.query('COMMIT');

        res.status(201).json({
            mensagem: 'Solicitação criada com sucesso.',
            solicitacao
        });

    } catch (erro) {

        if (client) {
            await client.query('ROLLBACK');
        }

        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao criar solicitação.'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
}

// ==========================================
// CONSULTA SQL BASE
// ==========================================

const consultaBase = `
    SELECT
        s.id,
        s.aluno_id AS "alunoId",
        a.nome AS aluno,
        s.professor_id AS "professorId",
        p.nome AS professor,
        s.finalidade,
        s.status,
        s.data_solicitacao AS "dataSolicitacao",
        s.observacao_professor AS "observacaoProfessor",
        s.observacao_nuarte AS "observacaoNuarte",

        (
            SELECT COALESCE(
                json_agg(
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
                    )
                    ORDER BY i.nome
                ),
                '[]'::json
            )
            FROM item_solicitacao si

            JOIN item i
                ON i.id = si.item_id

            JOIN categoria c
                ON c.id = i.categoria_id

            LEFT JOIN foto_item f
                ON f.item_id = i.id
                AND f.principal = TRUE

            WHERE si.solicitacao_id = s.id

        ) AS itens

    FROM solicitacao s

    JOIN usuario a
        ON a.id = s.aluno_id

    JOIN usuario p
        ON p.id = s.professor_id

    JOIN campus cp
        ON cp.id = s.campus_id

    WHERE cp.sigla = 'PAR'
`;

// ==========================================
// LISTAR SOLICITAÇÕES DO ALUNO
// ==========================================

async function listarPorAluno(req, res) {

    const alunoId = req.usuario.id;

    if (!idValido(alunoId)) {
        return res.status(400).json({
            mensagem: 'ID do aluno inválido.'
        });
    }

    try {

        const resultado = await pool.query(`
            ${consultaBase}

            AND s.aluno_id = $1

            ORDER BY s.data_solicitacao DESC
        `, [alunoId]);

        res.json(resultado.rows);

    } catch (erro) {

        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao listar solicitações do aluno.'
        });
    }
}

// ==========================================
// LISTAR SOLICITAÇÕES DO PROFESSOR
// ==========================================

async function listarPorProfessor(req, res) {

    const professorId = req.usuario.id;

    if (!idValido(professorId)) {
        return res.status(400).json({
            mensagem: 'ID do professor inválido.'
        });
    }

    try {

        const resultado = await pool.query(`
            ${consultaBase}

            AND s.professor_id = $1

            AND s.status = 'AGUARDANDO_PROFESSOR'

            ORDER BY s.data_solicitacao ASC
        `, [professorId]);

        res.json(resultado.rows);

    } catch (erro) {

        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao listar solicitações do professor.'
        });
    }
}

// ==========================================
// LISTAR SOLICITAÇÕES DO NUARTE
// ==========================================

async function listarNuarte(req, res) {

    try {

        const resultado = await pool.query(`
            ${consultaBase}

            AND s.status = 'AGUARDANDO_NUARTE'

            ORDER BY s.data_solicitacao ASC
        `);

        res.json(resultado.rows);

    } catch (erro) {

        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao listar solicitações do NUARTE.'
        });
    }
}

// ==========================================
// AVALIAÇÃO DO PROFESSOR
// ==========================================

async function avaliarProfessor(req, res) {

    const solicitacaoId = Number(req.params.id);

    const professorId = req.usuario.id;

    const {
        decisao,
        observacao
    } = req.body;

    // Validar os IDs

    if (
        !idValido(solicitacaoId) ||
        !idValido(professorId)
    ) {
        return res.status(400).json({
            mensagem: 'ID inválido.'
        });
    }

    // Validar a decisão

    if (!['DEFERIR', 'INDEFERIR'].includes(decisao)) {
        return res.status(400).json({
            mensagem: 'Decisão inválida.'
        });
    }

    // Validar a observação

    if (
        observacao !== undefined &&
        observacao !== null &&
        typeof observacao !== 'string'
    ) {
        return res.status(400).json({
            mensagem: 'Observação inválida.'
        });
    }

    const observacaoTratada = observacao?.trim() || null;

    // Indeferimento exige justificativa

    if (
        decisao === 'INDEFERIR' &&
        !observacaoTratada
    ) {
        return res.status(400).json({
            mensagem: 'Informe o motivo do indeferimento.'
        });
    }

    try {

        const novoStatus =
            decisao === 'DEFERIR'
                ? 'AGUARDANDO_NUARTE'
                : 'INDEFERIDA_PROFESSOR';

        const resultado = await pool.query(`
            UPDATE solicitacao s

            SET
                status = $1,
                observacao_professor = $2,
                data_avaliacao_professor = NOW()

            FROM campus c, usuario p

            WHERE s.id = $3
            AND s.professor_id = $4
            AND s.status = 'AGUARDANDO_PROFESSOR'

            AND c.id = s.campus_id
            AND c.sigla = 'PAR'

            AND p.id = s.professor_id
            AND p.campus_id = s.campus_id
            AND p.tipo = 'PROFESSOR'
            AND p.ativo = TRUE

            RETURNING
                s.id,
                s.status,
                s.observacao_professor,
                s.data_avaliacao_professor

        `, [
            novoStatus,
            observacaoTratada,
            solicitacaoId,
            professorId
        ]);

        if (resultado.rowCount === 0) {
            return res.status(409).json({
                mensagem:
                    'Solicitação inexistente, não autorizada ou já avaliada.'
            });
        }

        res.json({
            mensagem:
                decisao === 'DEFERIR'
                    ? 'Solicitação deferida com sucesso.'
                    : 'Solicitação indeferida com sucesso.',

            solicitacao: resultado.rows[0]
        });

    } catch (erro) {

        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao avaliar solicitação.'
        });
    }
}


// ==========================================
// AVALIAÇÃO DO NUARTE
// ==========================================

async function avaliarNuarte(req, res) {

    const solicitacaoId = Number(req.params.id);

    const usuarioId = req.usuario.id;

    const {
        decisao,
        observacao
    } = req.body;

    // Validar IDs

    if (
        !idValido(solicitacaoId) ||
        !idValido(usuarioId)
    ) {
        return res.status(400).json({
            mensagem: 'ID inválido.'
        });
    }

    // Validar decisão

    if (!['APROVAR', 'NEGAR'].includes(decisao)) {
        return res.status(400).json({
            mensagem: 'Decisão inválida.'
        });
    }

    // Validar observação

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

    if (
        decisao === 'NEGAR' &&
        !observacaoTratada
    ) {
        return res.status(400).json({
            mensagem: 'Informe o motivo da negativa.'
        });
    }

    let client;

    try {

        client = await pool.connect();

        await client.query('BEGIN');

        // Verificar e bloquear a solicitação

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

        // Verificar permissão do usuário

        const vinculo = await client.query(`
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

        `, [
            usuarioId,
            solicitacao.campus_id
        ]);

        if (vinculo.rowCount === 0) {

            await client.query('ROLLBACK');

            return res.status(403).json({
                mensagem: 'Usuário sem permissão para avaliar.'
            });
        }

        // Verificar status atual

        if (
            solicitacao.status !== 'AGUARDANDO_NUARTE'
        ) {

            await client.query('ROLLBACK');

            return res.status(409).json({
                mensagem:
                    'A solicitação não aguarda avaliação do NUARTE.'
            });
        }

        // Reservar itens em caso de aprovação

        if (decisao === 'APROVAR') {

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
                    mensagem:
                        'A solicitação não possui itens.'
                });
            }

            // Identificar itens indisponíveis

            const indisponiveis = itens.filter(item =>
                item.status !== 'DISPONIVEL' ||
                !item.ativo ||
                item.campus_id !== solicitacao.campus_id
            );

            if (indisponiveis.length > 0) {

                await client.query('ROLLBACK');

                return res.status(409).json({
                    mensagem:
                        'Um ou mais itens estão indisponíveis.',

                    itensIndisponiveis:
                        indisponiveis.map(item => ({
                            id: item.id,
                            nome: item.nome,
                            status: item.status
                        }))
                });
            }

            const idsItens = itens.map(item => item.id);

            // Reservar todos os itens

            await client.query(`
                UPDATE item

                SET
                    status = 'RESERVADO',
                    atualizado_em = NOW()

                WHERE id = ANY($1::integer[])

            `, [idsItens]);
        }

        // Atualizar solicitação

        const novoStatus =
            decisao === 'APROVAR'
                ? 'APROVADA'
                : 'NEGADA_NUARTE';

        const resultado = await client.query(`
            UPDATE solicitacao

            SET
                status = $1,
                observacao_nuarte = $2,
                avaliado_por_nuarte = $3,
                data_avaliacao_nuarte = NOW()

            WHERE id = $4

            RETURNING *

        `, [
            novoStatus,
            observacaoTratada,
            usuarioId,
            solicitacaoId
        ]);

        await client.query('COMMIT');

        res.json({
            mensagem:
                decisao === 'APROVAR'
                    ? 'Solicitação aprovada com sucesso.'
                    : 'Solicitação negada com sucesso.',

            solicitacao: resultado.rows[0]
        });

    } catch (erro) {

        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (erroRollback) {
                console.error(erroRollback);
            }
        }

        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao avaliar solicitação.'
        });

    } finally {

        if (client) {
            client.release();
        }
    }
}

// ==========================================
// LISTAR SOLICITAÇÕES APROVADAS
// ==========================================

async function listarAprovadas(req, res) {

    try {

        const resultado = await pool.query(`
            ${consultaBase}

            AND s.status = 'APROVADA'

            ORDER BY s.data_avaliacao_nuarte ASC
        `);

        res.json(resultado.rows);

    } catch (erro) {

        console.error(erro);

        res.status(500).json({
            mensagem:
                'Erro ao listar solicitações aprovadas.'
        });
    }
}

// ==========================================
// EXPORTAÇÕES
// ==========================================

module.exports = {
    criar,
    listarPorAluno,
    listarPorProfessor,
    listarNuarte,
    avaliarProfessor,
    avaliarNuarte,
    listarAprovadas
};