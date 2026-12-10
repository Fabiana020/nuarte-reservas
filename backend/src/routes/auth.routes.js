
const express = require('express');

const {
    rateLimit
} = require('express-rate-limit');

const router = express.Router();

const controller = require(
    '../controllers/auth.controller'
);

const {
    autenticar,
    autorizar
} = require('../middlewares/auth.middleware');

const limitarLogin = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 10,

    standardHeaders: 'draft-7',

    legacyHeaders: false,

    skipSuccessfulRequests: true,

    message: {

        mensagem:
            'Muitas tentativas de login. Tente novamente mais tarde.'
    }
});

router.post(

    '/login',

    limitarLogin,

    controller.login
);

router.get(

    '/me',

    autenticar,

    controller.me
);

// Rotas temporárias para testar as permissões.

if (process.env.NODE_ENV !== 'production') {

    router.get(

        '/teste/nuarte',

        autenticar,

        autorizar(
            'BOLSISTA',
            'RESPONSAVEL'
        ),

        (req, res) => {

            res.json({

                mensagem:
                    'Acesso ao NUARTE autorizado.'
            });
        }
    );

    router.get(

        '/teste/responsavel',

        autenticar,

        autorizar('RESPONSAVEL'),

        (req, res) => {

            res.json({

                mensagem:
                    'Acesso do responsável autorizado.'
            });
        }
    );

    router.get(

        '/teste/professor',

        autenticar,

        autorizar('PROFESSOR'),

        (req, res) => {

            res.json({

                mensagem:
                    'Acesso do professor autorizado.'
            });
        }
    );

    router.get(

        '/teste/aluno',

        autenticar,

        autorizar('ALUNO'),

        (req, res) => {

            res.json({

                mensagem:
                    'Acesso do aluno autorizado.'
            });
        }
    );
}

module.exports = router;
