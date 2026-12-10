
const pool = require('../config/database');

async function buscarUsuarioPorId(id) {

    const resultado = await pool.query(`
        SELECT

            u.id,

            u.nome,

            u.matricula,

            u.email,

            u.telefone,

            u.tipo,

            u.campus_id AS "campusId",

            c.nome AS campus,

            u.receber_email AS "receberEmail",

            u.receber_sms AS "receberSms",

            v.papel AS "papelNuarte"

        FROM usuario u

        JOIN campus c
            ON c.id = u.campus_id

        LEFT JOIN vinculo_nuarte v
            ON v.usuario_id = u.id

            AND v.campus_id = u.campus_id

            AND v.ativo = TRUE

        WHERE u.id = $1

          AND u.ativo = TRUE

          AND c.sigla = 'PAR'

        LIMIT 1
    `, [id]);

    if (resultado.rowCount === 0) {

        return null;
    }

    const usuario = resultado.rows[0];

    const papeis = [usuario.tipo];

    if (usuario.papelNuarte) {

        papeis.push(usuario.papelNuarte);
    }

    return {

        ...usuario,

        papeis
    };
}

module.exports = {

    buscarUsuarioPorId
};
