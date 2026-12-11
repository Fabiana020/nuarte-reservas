
const express = require('express');

const router = express.Router();

const controller = require(
    '../controllers/bolsista.controller'
);

const { autenticar, autorizar } = require('../middlewares/auth.middleware');

router.use(autenticar, autorizar('RESPONSAVEL'));

router.get(
    '/',
    controller.listar
);

router.get(
    '/elegiveis',
    controller.listarElegiveis
);

router.post(
    '/',
    controller.adicionar
);

router.patch(
    '/:id/encerrar',
    controller.encerrar
);

module.exports = router;
