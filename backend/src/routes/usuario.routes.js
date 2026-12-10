const express = require('express');
const usuarioController = require(
    '../controllers/usuario.controller'
);

const router = express.Router();

router.get(
    '/professores',
    usuarioController.listarProfessores
);

module.exports = router;