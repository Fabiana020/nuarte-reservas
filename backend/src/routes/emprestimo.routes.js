const express = require('express');

const emprestimoController = require('../controllers/emprestimo.controller');

const {
    autenticar,
    autorizar
} = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(
    autenticar,
    autorizar('BOLSISTA', 'RESPONSAVEL')
);

// Listar empréstimos

router.get(
    '/',
    emprestimoController.listar
);

// Registrar retirada

router.post(
    '/',
    emprestimoController.registrarRetirada
);

// Registrar devolução individual

router.patch(
    '/:emprestimoId/itens/:itemId/devolver',
    emprestimoController.devolverItem
);

module.exports = router;