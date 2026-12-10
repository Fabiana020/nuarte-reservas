
const pool = require('../config/database');

const fs = require('fs/promises');

const path = require('path');

const sharp = require('sharp');

const { randomUUID } = require('crypto');

const { excluirArquivoLocal } = require('../services/armazenamento.service');

// ==========================================
// CONFIGURAÇÕES
// ==========================================

const pastaUploads = path.resolve(
    __dirname,
    '../../uploads'
);

const URL_PUBLICA = (
    process.env.URL_PUBLICA ||
    'http://localhost:3000'
).replace(/\/+$/, '');

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function idValido(id) {

    return Number.isInteger(id) &&
        id > 0 &&
        id <= 2147483647;
}

function falhar(status, mensagem) {

    const erro = new Error(mensagem);

    erro.status = status;

    throw erro;
}

// ==========================================
// VERIFICAR PERMISSÃO
// ==========================================

async function verificarPermissao(
    client,
    usuarioId
) {

    if (!idValido(usuarioId)) {

        falhar(400, 'Usuário inválido.');
    }

    const resultado = await client.query(`
        SELECT c.id AS campus_id

        FROM vinculo_nuarte v

        JOIN usuario u
            ON u.id = v.usuario_id

        JOIN campus c
            ON c.id = v.campus_id

        WHERE v.usuario_id = $1

          AND v.ativo = TRUE

          AND u.ativo = TRUE

          AND u.campus_id = c.id

          AND v.papel IN (
              'BOLSISTA',
              'RESPONSAVEL'
          )

          AND c.sigla = 'PAR'

        FOR SHARE OF v, u
    `, [usuarioId]);

    if (resultado.rowCount === 0) {

        falhar(403, 'Usuário sem permissão.');
    }

    return resultado.rows[0].campus_id;
}

// ==========================================
// BUSCAR E BLOQUEAR ITEM
// ==========================================

async function buscarItem(
    client,
    itemId,
    campusId
) {

    if (!idValido(itemId)) {

        falhar(400, 'Item inválido.');
    }

    const resultado = await client.query(`
        SELECT id

        FROM item

        WHERE id = $1

          AND campus_id = $2

        FOR UPDATE
    `, [
        itemId,
        campusId
    ]);

    if (resultado.rowCount === 0) {

        falhar(404, 'Item não encontrado.');
    }
}

// ==========================================
// EXECUTAR TRANSAÇÃO
// ==========================================

async function executar(
    res,
    usuarioId,
    itemId,
    operacao,
    statusSucesso = 200
) {

    let client;

    let arquivoCriado = null;

    let arquivoRemovido = null;

    let commitRealizado = false;

    try {

        client = await pool.connect();

        await client.query('BEGIN');

        const campusId = await verificarPermissao(
            client,
            usuarioId
        );

        await buscarItem(
            client,
            itemId,
            campusId
        );

        const resultado = await operacao(
            client,
            {

                registrarArquivoCriado: (arquivo) => {

                    arquivoCriado = arquivo;
                },

                registrarArquivoRemovido: (url) => {

                    arquivoRemovido = url;
                }
            }
        );

        await client.query('COMMIT');

        commitRealizado = true;

        if (arquivoRemovido) {

            await excluirArquivoLocal(
                arquivoRemovido
            ).catch(console.error);
        }

        return res.status(statusSucesso).json(
            resultado
        );

    } catch (erro) {

        if (client && !commitRealizado) {

            await client.query('ROLLBACK')
                .catch(console.error);
        }

        if (
            arquivoCriado &&
            !commitRealizado
        ) {

            await fs.unlink(arquivoCriado)
                .catch(console.error);
        }

        if (erro.status) {

            return res.status(erro.status).json({
                mensagem: erro.message
            });
        }

        console.error(erro);

        return res.status(500).json({
            mensagem:
                'Erro ao gerenciar fotografias.'
        });

    } finally {

        if (client) {

            client.release();
        }
    }
}

// ==========================================
// LISTAR FOTOGRAFIAS PÚBLICAS
// ==========================================

async function listar(req, res) {

    const itemId = Number(req.params.itemId);

    if (!idValido(itemId)) {

        return res.status(400).json({
            mensagem: 'Item inválido.'
        });
    }

    try {

        const resultado = await pool.query(`
            SELECT
                f.id,
                f.url,
                f.principal

            FROM foto_item f

            JOIN item i
                ON i.id = f.item_id

            JOIN campus c
                ON c.id = i.campus_id

            WHERE i.id = $1

              AND i.ativo = TRUE

              AND c.sigla = 'PAR'

            ORDER BY
                f.principal DESC,
                f.id ASC
        `, [itemId]);

        return res.json(resultado.rows);

    } catch (erro) {

        console.error(erro);

        return res.status(500).json({
            mensagem:
                'Erro ao listar fotografias.'
        });
    }
}

// ==========================================
// LISTAR FOTOGRAFIAS ADMINISTRATIVAS
// ==========================================

async function listarGerenciamento(req, res) {

    const itemId = Number(req.params.itemId);

    const usuarioId = Number(
        req.query.usuarioId
    );

    return executar(
        res,
        usuarioId,
        itemId,
        async (client) => {

            const resultado = await client.query(`
                SELECT
                    id,
                    url,
                    principal

                FROM foto_item

                WHERE item_id = $1

                ORDER BY
                    principal DESC,
                    id ASC
            `, [itemId]);

            return resultado.rows;
        }
    );
}

// ==========================================
// CADASTRAR FOTOGRAFIA
// ==========================================

async function adicionar(req, res) {

    const itemId = Number(req.params.itemId);

    const usuarioId = Number(
        req.body.usuarioId
    );

    return executar(
        res,
        usuarioId,
        itemId,
        async (client, arquivos) => {

            if (!req.file) {

                falhar(
                    400,
                    'Nenhuma fotografia foi enviada.'
                );
            }

            let imagem;

            try {

                const entrada = sharp(
                    req.file.buffer,
                    {
                        limitInputPixels: 25000000
                    }
                );

                const metadados =
                    await entrada.metadata();

                if (
                    ![
                        'jpeg',
                        'png',
                        'webp'
                    ].includes(metadados.format)
                ) {

                    falhar(
                        400,
                        'Formato de imagem inválido.'
                    );
                }

                imagem = await entrada

                    .rotate()

                    .resize({
                        width: 1600,
                        height: 1600,
                        fit: 'inside',
                        withoutEnlargement: true
                    })

                    .webp({
                        quality: 85
                    })

                    .toBuffer();

            } catch (erro) {

                falhar(
                    400,
                    'Arquivo de imagem inválido ou incompatível.'
                );
            }

            await fs.mkdir(
                pastaUploads,
                {
                    recursive: true
                }
            );

            const nome =
                `${randomUUID()}.webp`;

            const caminho = path.join(
                pastaUploads,
                nome
            );

            arquivos.registrarArquivoCriado(
                caminho
            );

            await fs.writeFile(
                caminho,
                imagem,
                { flag: 'wx' }
            );

            const url =
                `${URL_PUBLICA}/uploads/${nome}`;

            const existente = await client.query(`
                SELECT id

                FROM foto_item

                WHERE item_id = $1

                  AND principal = TRUE
            `, [itemId]);

            const principal =
                existente.rowCount === 0;

            const resultado = await client.query(`
                INSERT INTO foto_item (
                    item_id,
                    url,
                    principal
                )

                VALUES ($1, $2, $3)

                RETURNING
                    id,
                    url,
                    principal
            `, [
                itemId,
                url,
                principal
            ]);

            return {
                mensagem:
                    'Fotografia cadastrada com sucesso!',

                foto: resultado.rows[0]
            };
        },
        201
    );
}

// ==========================================
// DEFINIR FOTOGRAFIA PRINCIPAL
// ==========================================

async function definirPrincipal(req, res) {

    const itemId = Number(req.params.itemId);

    const fotoId = Number(req.params.fotoId);

    const {
        usuarioId
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        itemId,
        async (client) => {

            if (!idValido(fotoId)) {

                falhar(400, 'Fotografia inválida.');
            }

            const foto = await client.query(`
                SELECT id

                FROM foto_item

                WHERE id = $1

                  AND item_id = $2
            `, [
                fotoId,
                itemId
            ]);

            if (foto.rowCount === 0) {

                falhar(
                    404,
                    'Fotografia não encontrada.'
                );
            }

            await client.query(`
                UPDATE foto_item

                SET principal = FALSE

                WHERE item_id = $1

                  AND principal = TRUE
            `, [itemId]);

            const resultado = await client.query(`
                UPDATE foto_item

                SET principal = TRUE

                WHERE id = $1

                  AND item_id = $2

                RETURNING
                    id,
                    url,
                    principal
            `, [
                fotoId,
                itemId
            ]);

            return {
                mensagem:
                    'Fotografia principal atualizada!',

                foto: resultado.rows[0]
            };
        }
    );
}

// ==========================================
// EXCLUIR FOTOGRAFIA
// ==========================================

async function excluir(req, res) {

    const itemId = Number(req.params.itemId);

    const fotoId = Number(req.params.fotoId);

    const {
        usuarioId
    } = req.body || {};

    return executar(
        res,
        usuarioId,
        itemId,
        async (client, arquivos) => {

            if (!idValido(fotoId)) {

                falhar(400, 'Fotografia inválida.');
            }

            const resultado = await client.query(`
                DELETE FROM foto_item

                WHERE id = $1

                  AND item_id = $2

                RETURNING
                    id,
                    url,
                    principal
            `, [
                fotoId,
                itemId
            ]);

            if (resultado.rowCount === 0) {

                falhar(
                    404,
                    'Fotografia não encontrada.'
                );
            }

            const foto = resultado.rows[0];

            if (foto.principal) {

                await client.query(`
                    UPDATE foto_item

                    SET principal = TRUE

                    WHERE id = (

                        SELECT id

                        FROM foto_item

                        WHERE item_id = $1

                        ORDER BY id ASC

                        LIMIT 1
                    )
                `, [itemId]);
            }

            arquivos.registrarArquivoRemovido(
                foto.url
            );

            return {
                mensagem:
                    'Fotografia excluída com sucesso!'
            };
        }
    );
}

// ==========================================
// EXPORTAR FUNÇÕES
// ==========================================

module.exports = {
    listar,
    listarGerenciamento,
    adicionar,
    definirPrincipal,
    excluir
};
