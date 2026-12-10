
const bcrypt = require('bcryptjs');

const jwt = require('jsonwebtoken');

const pool = require('../config/database');

const {
    buscarUsuarioPorId
} = require('../services/identidade.service');

// Hash auxiliar para reduzir diferenças de tempo
// entre usuários existentes e inexistentes.

const hashAuxiliar = bcrypt.hashSync(
    'credencial-inexistente',
    12
);

// ==========================================
// LOGIN LOCAL
// ==========================================

async function login(req, res) {

    if (
        process.env.AUTH_LOCAL_HABILITADA !== 'true'
    ) {

        return res.status(503).json({

            mensagem:
                'Autenticação local indisponível.'
        });
    }

    const {
        matricula,
        senha
    } = req.body || {};

    if (

        typeof matricula !== 'string' ||

        typeof senha !== 'string' ||

        !matricula.trim() ||

        !senha ||

        matricula.trim().length > 30 ||

        Buffer.byteLength(senha, 'utf8') > 72

    ) {

        return res.status(400).json({

            mensagem:
                'Informe matrícula e senha válidas.'
        });
    }

    try {

        const resultado = await pool.query(`
            SELECT

                u.id,

                cl.senha_hash

            FROM usuario u

            JOIN credencial_local cl
                ON cl.usuario_id = u.id

            JOIN campus c
                ON c.id = u.campus_id

            WHERE u.matricula = $1

              AND u.ativo = TRUE

              AND cl.ativo = TRUE

              AND c.sigla = 'PAR'
        `, [
            matricula.trim()
        ]);

        const registro = resultado.rows[0];

        const senhaValida = await bcrypt.compare(

            senha,

            registro?.senha_hash || hashAuxiliar
        );

        if (!registro || !senhaValida) {

            return res.status(401).json({

                mensagem:
                    'Matrícula ou senha inválida.'
            });
        }

        const usuario = await buscarUsuarioPorId(
            registro.id
        );

        if (!usuario) {

            return res.status(401).json({

                mensagem:
                    'Matrícula ou senha inválida.'
            });
        }

        const token = jwt.sign(

            {},

            process.env.JWT_SECRET,

            {

                algorithm: 'HS256',

                subject: String(usuario.id),

                issuer: 'nuarte-reservas',

                audience: 'nuarte-api',

                expiresIn: '2h'
            }
        );

        return res.json({

            mensagem:
                'Login realizado com sucesso!',

            token,

            usuario
        });

    } catch (erro) {

        console.error(erro);

        return res.status(500).json({

            mensagem:
                'Não foi possível realizar o login.'
        });
    }
}

// ==========================================
// CONSULTAR SESSÃO ATUAL
// ==========================================

function me(req, res) {

    return res.json(req.usuario);
}

module.exports = {

    login,

    me
};
