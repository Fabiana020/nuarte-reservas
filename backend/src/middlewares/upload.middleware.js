
const multer = require('multer');

// ==========================================
// CONFIGURAÇÃO DO UPLOAD
// ==========================================

const upload = multer({

    storage: multer.memoryStorage(),

    limits: {

        fileSize: 5 * 1024 * 1024,

        files: 1,

        fields: 5,

        parts: 6
    },

    fileFilter: (req, file, callback) => {

        const tiposPermitidos = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (
            !tiposPermitidos.includes(file.mimetype)
        ) {

            return callback(
                new Error(
                    'Envie uma imagem JPG, PNG ou WebP.'
                )
            );
        }

        callback(null, true);
    }
});

// ==========================================
// TRATAMENTO DE ERROS
// ==========================================

function receberFoto(req, res, next) {

    upload.single('foto')(
        req,
        res,
        (erro) => {

            if (erro) {

                if (
                    erro.code === 'LIMIT_FILE_SIZE'
                ) {

                    return res.status(413).json({
                        mensagem:
                            'A fotografia deve ter até 5 MB.'
                    });
                }

                return res.status(400).json({
                    mensagem: erro.message
                });
            }

            if (!req.file) {

                return res.status(400).json({
                    mensagem:
                        'Nenhuma fotografia foi enviada.'
                });
            }

            next();
        }
    );
}

module.exports = receberFoto;
