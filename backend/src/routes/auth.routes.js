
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

module.exports = router;
