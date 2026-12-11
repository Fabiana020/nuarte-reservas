const express = require('express');
const usuarioController = require(
    '../controllers/usuario.controller'
);

const router = express.Router();
const { autenticar, autorizar } = require('../middlewares/auth.middleware');

router.get(
    '/professores',
    autenticar,
    autorizar('ALUNO'),
    usuarioController.listarProfessores
);

router.get('/usuarios/me', autenticar, usuarioController.me);
router.patch('/usuarios/me/preferencias', autenticar, usuarioController.atualizarPreferencias);

module.exports = router;