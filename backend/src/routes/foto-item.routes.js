
const express = require('express');

const router = express.Router();

const {
    autenticar,
    autorizar
} = require('../middlewares/auth.middleware');

const equipeNuarte = autorizar(
    'BOLSISTA',
    'RESPONSAVEL'
);

const controller = require(
    '../controllers/foto-item.controller'
);

const receberFoto = require(
    '../middlewares/upload.middleware'
);

// Listar fotografias públicas

router.get(
    '/:itemId/fotos',
    controller.listar
);

// Listar fotografias administrativas

router.get(
    '/:itemId/fotos/gerenciamento',
    autenticar, equipeNuarte,
    controller.listarGerenciamento
);

// Adicionar fotografia

router.post(
    '/:itemId/fotos',
    autenticar, equipeNuarte,
    receberFoto,
    controller.adicionar
);

// Definir fotografia principal

router.patch(
    '/:itemId/fotos/:fotoId/principal',
    autenticar, equipeNuarte,
    controller.definirPrincipal
);

// Excluir fotografia

router.delete(
    '/:itemId/fotos/:fotoId',
    autenticar, equipeNuarte,
    controller.excluir
);

module.exports = router;
