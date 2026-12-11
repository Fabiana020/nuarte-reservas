
const express = require('express');

const router = express.Router();

const controller = require(
    '../controllers/notificacao.controller'
);

const {
    autenticar
} = require('../middlewares/auth.middleware');

router.use(autenticar);

router.get(
    '/',
    controller.listar
);

router.get(
    '/nao-lidas',
    controller.contarNaoLidas
);

router.patch(
    '/ler-todas',
    controller.marcarTodasComoLidas
);

router.patch(
    '/:id/ler',
    controller.marcarComoLida
);

module.exports = router;
