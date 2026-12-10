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

module.exports = {
    listarProfessores
};