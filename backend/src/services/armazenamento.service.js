
const fs = require('fs/promises');
const path = require('path');

const pastaUploads = path.resolve(
    __dirname,
    '../../uploads'
);

const URL_PUBLICA = (
    process.env.URL_PUBLICA ||
    'http://localhost:3000'
).replace(/\/+$/, '');

async function excluirArquivoLocal(url) {

    const prefixo = `${URL_PUBLICA}/uploads/`;

    if (
        typeof url !== 'string' ||
        !url.startsWith(prefixo)
    ) {
        return;
    }

    const nome = url.slice(prefixo.length);

    if (
        !/^[a-f0-9-]{36}\.webp$/i.test(nome)
    ) {
        return;
    }

    const arquivo = path.join(
        pastaUploads,
        nome
    );

    try {

        await fs.unlink(arquivo);

    } catch (erro) {

        if (erro.code !== 'ENOENT') {
            throw erro;
        }
    }
}

module.exports = {
    excluirArquivoLocal
};
