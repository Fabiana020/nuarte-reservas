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
const producao = process.env.NODE_ENV === 'production';
const { pastaUploads } = require('./config/armazenamento');
const frontend = path.resolve(__dirname, '../../dist/nuarte-reservas/browser');
if (producao && process.env.AUTH_LOCAL_HABILITADA === 'true') throw new Error('Login local de demonstração proibido em produção.');
app.disable('x-powered-by');
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
});

const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: (process.env.CORS_ORIGINS || (producao ? '' : 'http://localhost:4200')).split(',').map(v => v.trim()).filter(Boolean)
}));

app.use(express.json());
app.use('/api/itens', itemRoutes);
app.use('/api', usuarioRoutes);
app.use('/api/solicitacoes', solicitacaoRoutes);
app.use('/api/emprestimos', emprestimoRoutes);
app.use('/api/categorias', categoriaRoutes);
app.use('/api/gerenciamento/itens', gerenciamentoItemRoutes);
app.use('/uploads', express.static(pastaUploads));
app.use('/api/itens', fotoItemRoutes);
app.use('/api/bolsistas', bolsistaRoutes);
app.use('/api/interesses', interesseRoutes);
app.use('/api/notificacoes', notificacaoRoutes);
app.use('/api/auth', authRoutes);

if (!producao && process.env.SERVIR_FRONTEND !== 'true') app.get('/', (req, res) => {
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

app.use('/api', (req, res) => res.status(404).json({ mensagem: 'Endpoint não encontrado.' }));
app.use('/uploads', (req, res) => res.sendStatus(404));
if (producao || process.env.SERVIR_FRONTEND === 'true') {
    app.use(express.static(frontend));
    app.get('/{*rota}', (req, res) => res.sendFile(path.join(frontend, 'index.html')));
}

app.listen(PORT, () => {
    console.log(
        `Servidor NUARTE rodando na porta ${PORT}`
    );
});