
const express = require('express');

const router = express.Router();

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
    controller.listarGerenciamento
);

// Adicionar fotografia

router.post(
    '/:itemId/fotos',
    receberFoto,
    controller.adicionar
);

// Definir fotografia principal

router.patch(
    '/:itemId/fotos/:fotoId/principal',
    controller.definirPrincipal
);

// Excluir fotografia

router.delete(
    '/:itemId/fotos/:fotoId',
    controller.excluir
);

module.exports = router;
