
function somenteProprioUsuario(parametro = 'id') {

    return (req, res, next) => {

        if (!req.usuario) {

            return res.status(401).json({
                mensagem: 'Autenticação necessária.'
            });
        }

        const id = Number(req.params[parametro]);

        if (
            !Number.isInteger(id) ||
            id <= 0 ||
            id > 2147483647
        ) {

            return res.status(400).json({
                mensagem: 'Usuário inválido.'
            });
        }

        if (id !== req.usuario.id) {

            return res.status(403).json({
                mensagem:
                    'Você não possui permissão para acessar os dados deste usuário.'
            });
        }

        return next();
    };
}

module.exports = {
    somenteProprioUsuario
};
