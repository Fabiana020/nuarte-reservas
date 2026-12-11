const pool = require('../config/database');

async function listarProfessores(req, res) {
    try {
        const resultado = await pool.query(`
            SELECT
                u.id,
                u.nome,
                u.matricula
            FROM usuario u
            JOIN campus c
                ON c.id = u.campus_id
            WHERE u.tipo = 'PROFESSOR'
            AND u.ativo = TRUE
            AND c.sigla = 'PAR'
            ORDER BY u.nome
        `);

        res.json(resultado.rows);

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao listar professores.'
        });
    }
}

function me(req, res) {
    return res.json(req.usuario);
}

async function atualizarPreferencias(req, res) {
    const { receberEmail, receberSms, telefone } = req.body || {};
    if (typeof receberEmail !== 'boolean' || typeof receberSms !== 'boolean' ||
        (telefone !== undefined && telefone !== null &&
         (typeof telefone !== 'string' || telefone.trim().length > 20))) {
        return res.status(400).json({ mensagem: 'Preferências inválidas.' });
    }
    try {
        const resultado = await pool.query(`
            UPDATE usuario
            SET receber_email = $1, receber_sms = $2,
                telefone = CASE WHEN $3::boolean THEN $4::varchar ELSE telefone END
            WHERE id = $5 AND ativo = TRUE AND campus_id = $6
              AND (NOT $2::boolean OR NULLIF(BTRIM(CASE WHEN $3::boolean THEN $4::varchar ELSE telefone END), '') IS NOT NULL)
            RETURNING receber_email AS "receberEmail", receber_sms AS "receberSms", telefone
        `, [receberEmail, receberSms, telefone !== undefined,
            telefone?.trim() || null, req.usuario.id, req.usuario.campusId]);
        if (!resultado.rowCount) {
            return res.status(400).json({ mensagem: 'Usuário indisponível ou telefone necessário para SMS.' });
        }
        return res.json({ mensagem: 'Preferências atualizadas.', ...resultado.rows[0] });
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: 'Erro ao atualizar preferências.' });
    }
}

module.exports = { listarProfessores, me, atualizarPreferencias };