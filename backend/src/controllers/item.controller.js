const pool = require('../config/database');

const consultaBase = `
    SELECT
        i.id,
        i.nome,
        i.descricao,
        c.nome AS categoria,
        i.status,
        COALESCE(
            f.url,
            'https://placehold.co/400x500'
        ) AS imagem
    FROM item i
    JOIN categoria c
        ON c.id = i.categoria_id
    JOIN campus cp
        ON cp.id = i.campus_id
    LEFT JOIN foto_item f
        ON f.item_id = i.id
        AND f.principal = TRUE
    WHERE i.ativo = TRUE
    AND cp.sigla = 'PAR'
`;

async function listar(req, res) {
    try {
        const resultado = await pool.query(`
            ${consultaBase}
            ORDER BY i.nome
        `);

        res.json(resultado.rows);

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao listar itens.'
        });
    }
}

async function buscarPorId(req, res) {
    try {
        const id = Number(req.params.id);

        if (
            !Number.isInteger(id) ||
            id <= 0 ||
            id > 2147483647
        ) {
            return res.status(400).json({
                mensagem: 'ID inválido.'
            });
        }

        const resultado = await pool.query(
            `
                ${consultaBase}
                AND i.id = $1
            `,
            [id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensagem: 'Item não encontrado.'
            });
        }

        res.json(resultado.rows[0]);

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao buscar item.'
        });
    }
}

module.exports = {
    listar,
    buscarPorId
};