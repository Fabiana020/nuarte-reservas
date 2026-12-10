const express = require('express');

const solicitacaoController = require(
    '../controllers/solicitacao.controller'
);

const router = express.Router();

// Criar solicitação

router.post(
    '/',
    solicitacaoController.criar
);

// Consultar solicitações

router.get(
    '/aluno/:id',
    solicitacaoController.listarPorAluno
);

router.get(
    '/professor/:id',
    solicitacaoController.listarPorProfessor
);

router.get(
    '/nuarte',
    solicitacaoController.listarNuarte
);

// Avaliação do professor

router.patch(
    '/:id/professor',
    solicitacaoController.avaliarProfessor
);

// Avaliação do NUARTE

router.patch(
    '/:id/nuarte',
    solicitacaoController.avaliarNuarte
);

router.get(
    '/aprovadas',
    solicitacaoController.listarAprovadas
);

module.exports = router;