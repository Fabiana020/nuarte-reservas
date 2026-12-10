
const jwt = require('jsonwebtoken');

const {
    buscarUsuarioPorId
} = require('../services/identidade.service');

async function autenticar(req, res, next) {

    const authorization = req.headers.authorization;

    if (
        !authorization ||
        !authorization.startsWith('Bearer ')
    ) {

        return res.status(401).json({

            mensagem:
                'Autenticação necessária.'
        });
    }

    const token = authorization.slice(7).trim();

    let dados;

    try {

        dados = jwt.verify(

            token,

            process.env.JWT_SECRET,

            {

                algorithms: ['HS256'],

                issuer: 'nuarte-reservas',

                audience: 'nuarte-api'
            }
        );

    } catch (erro) {

        return res.status(401).json({

            mensagem:
                'Sessão inválida ou expirada.'
        });
    }

    const usuarioId = Number(dados.sub);

    if (
        !Number.isInteger(usuarioId) ||
        usuarioId <= 0 ||
        usuarioId > 2147483647
    ) {

        return res.status(401).json({

            mensagem:
                'Identidade inválida.'
        });
    }

    try {

        const usuario = await buscarUsuarioPorId(
            usuarioId
        );

        if (!usuario) {

            return res.status(401).json({

                mensagem:
                    'Usuário não encontrado ou desativado.'
            });
        }

        req.usuario = usuario;

        return next();

    } catch (erro) {

        console.error(erro);

        return res.status(500).json({

            mensagem:
                'Não foi possível validar a sessão.'
        });
    }
}

function autorizar(...papeisPermitidos) {

    return (req, res, next) => {

        if (!req.usuario) {

            return res.status(401).json({

                mensagem:
                    'Autenticação necessária.'
            });
        }

        const permitido = papeisPermitidos.some(

            papel => req.usuario.papeis.includes(
                papel
            )
        );

        if (!permitido) {

            return res.status(403).json({

                mensagem:
                    'Você não possui permissão para esta operação.'
            });
        }

        return next();
    };
}

module.exports = {

    autenticar,

    autorizar
};
