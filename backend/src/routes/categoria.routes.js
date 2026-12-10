const express = require('express');

const router = express.Router();

const categoriaController = require(
    '../controllers/categoria.controller'
);

// Listar categorias ativas

router.get(
    '/',
    categoriaController.listar
);

// Listar todas as categorias

router.get(
    '/gerenciamento',
    categoriaController.listarTodas
);

// Cadastrar categoria

router.post(
    '/',
    categoriaController.criar
);

// Editar categoria

router.put(
    '/:id',
    categoriaController.editar
);

// Ativar ou desativar categoria

router.patch(
    '/:id/situacao',
    categoriaController.alterarSituacao
);

module.exports = router;