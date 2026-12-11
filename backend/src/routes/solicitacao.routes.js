
const express = require('express');

const router = express.Router();

const controller = require(
    '../controllers/solicitacao.controller'
);

const {
    autenticar,
    autorizar
} = require('../middlewares/auth.middleware');

const {
    somenteProprioUsuario
} = require('../middlewares/identidade.middleware');

router.use(autenticar);

// Criar solicitação

router.post(
    '/',
    autorizar('ALUNO'),
    controller.criar
);

// Solicitações do próprio aluno

router.get(
    '/aluno/:id',
    autorizar('ALUNO'),
    somenteProprioUsuario('id'),
    controller.listarPorAluno
);

// Solicitações do próprio professor

router.get(
    '/professor/:id',
    autorizar('PROFESSOR'),
    somenteProprioUsuario('id'),
    controller.listarPorProfessor
);

// Solicitações aguardando avaliação do NUARTE

router.get(
    '/nuarte',
    autorizar('BOLSISTA', 'RESPONSAVEL'),
    controller.listarNuarte
);

// Solicitações aprovadas

router.get(
    '/aprovadas',
    autorizar('BOLSISTA', 'RESPONSAVEL'),
    controller.listarAprovadas
);

// Avaliação do professor

router.patch(
    '/:id/professor',
    autorizar('PROFESSOR'),
    controller.avaliarProfessor
);

// Avaliação do NUARTE

router.patch(
    '/:id/nuarte',
    autorizar('BOLSISTA', 'RESPONSAVEL'),
    controller.avaliarNuarte
);

module.exports = router;
