const express = require('express');

const itemController = require(
    '../controllers/item.controller'
);

const router = express.Router();

router.get('/', itemController.listar);

router.get('/:id', itemController.buscarPorId);

module.exports = router;