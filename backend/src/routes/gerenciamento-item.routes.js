
const express = require('express');

const router = express.Router();

const controller = require(
    '../controllers/gerenciamento-item.controller'
);

// Listar todos os itens

router.get(
    '/',
    controller.listar
);

// Cadastrar item

router.post(
    '/',
    controller.criar
);

// Editar item

router.put(
    '/:id',
    controller.editar
);

// Alterar status de manutenção

router.patch(
    '/:id/status',
    controller.alterarStatus
);

// Ativar ou desativar

router.patch(
    '/:id/situacao',
    controller.alterarSituacao
);

// Excluir permanentemente

router.delete(
    '/:id',
    controller.excluir
);

module.exports = router;
