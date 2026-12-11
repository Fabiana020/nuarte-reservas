
const express = require('express');

const router = express.Router();

const controller = require(
    '../controllers/interesse.controller'
);

const { autenticar, autorizar } = require('../middlewares/auth.middleware');

router.use(autenticar, autorizar('ALUNO'));

router.get(
    '/',
    controller.listar
);

router.post(
    '/',
    controller.adicionar
);

router.patch(
    '/:id/cancelar',
    controller.cancelar
);

module.exports = router;
