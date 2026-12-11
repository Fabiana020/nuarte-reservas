
const express = require('express');

const router = express.Router();

const controller = require(
    '../controllers/categoria.controller'
);

const {
    autenticar,
    autorizar
} = require('../middlewares/auth.middleware');

const equipeNuarte = autorizar(
    'BOLSISTA',
    'RESPONSAVEL'
);

// Rota pública

router.get(
    '/',
    controller.listar
);

// Rotas administrativas

router.get(
    '/gerenciamento',
    autenticar,
    equipeNuarte,
    controller.listarTodas
);

router.post(
    '/',
    autenticar,
    equipeNuarte,
    controller.criar
);

router.put(
    '/:id',
    autenticar,
    equipeNuarte,
    controller.editar
);

router.patch(
    '/:id/situacao',
    autenticar,
    equipeNuarte,
    controller.alterarSituacao
);

module.exports = router;
