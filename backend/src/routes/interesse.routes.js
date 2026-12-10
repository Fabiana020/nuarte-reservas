
const express = require('express');

const router = express.Router();

const controller = require(
    '../controllers/interesse.controller'
);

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
