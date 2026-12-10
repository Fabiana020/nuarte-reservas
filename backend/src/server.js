require('dotenv').config();

if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 64
) {

    throw new Error(
        'JWT_SECRET ausente ou insuficiente.'
    );
}

const express = require('express');
const cors = require('cors');
const pool = require('./config/database');
const itemRoutes = require('./routes/item.routes');
const usuarioRoutes = require('./routes/usuario.routes');
const solicitacaoRoutes = require('./routes/solicitacao.routes');
const emprestimoRoutes = require('./routes/emprestimo.routes');
const gerenciamentoItemRoutes = require('./routes/gerenciamento-item.routes');
const categoriaRoutes = require('./routes/categoria.routes');
const path = require('path');
const fotoItemRoutes = require('./routes/foto-item.routes');
const bolsistaRoutes = require('./routes/bolsista.routes');
const interesseRoutes = require('./routes/interesse.routes');
const notificacaoRoutes = require('./routes/notificacao.routes');
const authRoutes = require('./routes/auth.routes');

const app = express();

const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: 'http://localhost:4200'
}));

app.use(express.json());
app.use('/api/itens', itemRoutes);
app.use('/api', usuarioRoutes);
app.use('/api/solicitacoes', solicitacaoRoutes);
app.use('/api/emprestimos', emprestimoRoutes);
app.use('/api/categorias', categoriaRoutes);
app.use('/api/gerenciamento/itens', gerenciamentoItemRoutes);
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/api/itens', fotoItemRoutes);
app.use('/api/bolsistas', bolsistaRoutes);
app.use('/api/interesses', interesseRoutes);
app.use('/api/notificacoes', notificacaoRoutes);
app.use('/api/auth', authRoutes);

app.get('/', (req, res) => {
    res.json({
        mensagem: 'API do NUARTE funcionando!'
    });
});

app.get('/api/health', async (req, res) => {
    try {
        const resultado = await pool.query(
            'SELECT NOW() AS horario'
        );

        res.json({
            status: 'online',
            banco: 'conectado',
            horario: resultado.rows[0].horario
        });

    } catch (erro) {
        console.error('Erro no banco:', erro);

        res.status(500).json({
            status: 'erro',
            banco: 'desconectado'
        });
    }
});

app.listen(PORT, () => {
    console.log(
        `Servidor NUARTE rodando na porta ${PORT}`
    );
});