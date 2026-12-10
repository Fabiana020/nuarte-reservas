
require('dotenv').config();

const bcrypt = require('bcryptjs');

const pool = require('../src/config/database');

async function executar() {

    let client;

    try {

        if (
            process.env.AUTH_LOCAL_HABILITADA !== 'true' ||
            process.env.NODE_ENV === 'production'
        ) {

            throw new Error(
                'Credenciais de teste não permitidas neste ambiente.'
            );
        }

        const senha = process.env.SENHA_TESTE;

        if (!senha || senha.length < 12) {

            throw new Error(
                'Defina SENHA_TESTE com pelo menos 12 caracteres.'
            );
        }

        if (Buffer.byteLength(senha, 'utf8') > 72) {

            throw new Error(
                'A senha deve possuir até 72 bytes.'
            );
        }

        client = await pool.connect();

        await client.query('BEGIN');

        const matriculas = [

            'TESTE001',

            'TESTE002',

            'TESTE003',

            'TESTE004'
        ];

        const usuarios = await client.query(`
            SELECT u.id, u.matricula

            FROM usuario u

            JOIN campus c
                ON c.id = u.campus_id

            WHERE u.matricula = ANY($1::text[])

              AND c.sigla = 'PAR'

              AND u.ativo = TRUE

            ORDER BY u.matricula
        `, [matriculas]);

        if (usuarios.rowCount !== 4) {

            throw new Error(
                'Os quatro usuários de teste não foram encontrados.'
            );
        }

        for (const usuario of usuarios.rows) {

            const hash = await bcrypt.hash(
                senha,
                12
            );

            await client.query(`
                INSERT INTO credencial_local (

                    usuario_id,

                    senha_hash,

                    ativo
                )

                VALUES ($1, $2, TRUE)

                ON CONFLICT (usuario_id)

                DO UPDATE SET

                    senha_hash = EXCLUDED.senha_hash,

                    ativo = TRUE,

                    atualizado_em = NOW()
            `, [
                usuario.id,
                hash
            ]);
        }

        await client.query('COMMIT');

        console.log(
            'Credenciais dos quatro usuários de teste configuradas!'
        );

    } catch (erro) {

        if (client) {

            await client.query('ROLLBACK')
                .catch(console.error);
        }

        console.error(erro.message);

        process.exitCode = 1;

    } finally {

        if (client) {

            client.release();
        }

        await pool.end();
    }
}

executar();
