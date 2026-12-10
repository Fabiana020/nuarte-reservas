BEGIN;

-- CAMPUS

INSERT INTO campus (nome, sigla)
VALUES ('IFRN - Campus Parnamirim', 'PAR')
ON CONFLICT (sigla) DO NOTHING;

-- USUÁRIOS FICTÍCIOS

INSERT INTO usuario (
    campus_id,
    matricula,
    nome,
    email,
    tipo
)
SELECT
    c.id,
    u.matricula,
    u.nome,
    u.email,
    u.tipo
FROM campus c
CROSS JOIN (
    VALUES
        (
            'TESTE001',
            'Aluno Teste',
            'aluno@example.com',
            'ALUNO'
        ),
        (
            'TESTE002',
            'Professor Teste',
            'professor@example.com',
            'PROFESSOR'
        ),
        (
            'TESTE003',
            'Bolsista Teste',
            'bolsista@example.com',
            'ALUNO'
        ),
        (
            'TESTE004',
            'Responsável Teste',
            'responsavel@example.com',
            'PROFESSOR'
        )
) AS u(matricula, nome, email, tipo)
WHERE c.sigla = 'PAR'
ON CONFLICT (matricula) DO NOTHING;

-- VÍNCULOS COM O NUARTE

INSERT INTO vinculo_nuarte (
    usuario_id,
    campus_id,
    papel
)
SELECT
    id,
    campus_id,
    'RESPONSAVEL'
FROM usuario
WHERE matricula = 'TESTE004'
ON CONFLICT DO NOTHING;

INSERT INTO vinculo_nuarte (
    usuario_id,
    campus_id,
    papel,
    adicionado_por
)
SELECT
    b.id,
    b.campus_id,
    'BOLSISTA',
    r.id
FROM usuario b
CROSS JOIN usuario r
WHERE b.matricula = 'TESTE003'
AND r.matricula = 'TESTE004'
ON CONFLICT DO NOTHING;

-- CATEGORIAS

INSERT INTO categoria (campus_id, nome)
SELECT c.id, cat.nome
FROM campus c
CROSS JOIN (
    VALUES
        ('Vestimentas'),
        ('Acessórios'),
        ('Objetos cênicos'),
        ('Cenários')
) AS cat(nome)
WHERE c.sigla = 'PAR'
ON CONFLICT (campus_id, nome) DO NOTHING;

-- ITENS DO CATÁLOGO

INSERT INTO item (
    campus_id,
    categoria_id,
    nome,
    descricao,
    status,
    criado_por
)
SELECT
    c.campus_id,
    c.id,
    i.nome,
    i.descricao,
    'DISPONIVEL',
    u.id
FROM categoria c
JOIN campus cp ON cp.id = c.campus_id
CROSS JOIN (
    VALUES
        (
            'Vestimentas',
            'Vestido vermelho',
            'Vestido longo vermelho tamanho M.'
        ),
        (
            'Acessórios',
            'Chapéu preto',
            'Chapéu preto para figurinos.'
        ),
        (
            'Objetos cênicos',
            'Bengala cenográfica',
            'Bengala utilizada em apresentações.'
        ),
        (
            'Cenários',
            'Painel de madeira',
            'Painel utilizado em cenários teatrais.'
        )
) AS i(categoria, nome, descricao)
JOIN usuario u ON u.matricula = 'TESTE004'
WHERE c.nome = i.categoria
AND cp.sigla = 'PAR'
AND NOT EXISTS (
    SELECT 1
    FROM item existente
    WHERE existente.nome = i.nome
    AND existente.campus_id = c.campus_id
);

-- FOTOS PROVISÓRIAS

INSERT INTO foto_item (
    item_id,
    url,
    principal
)
SELECT
    i.id,
    'https://placehold.co/400x500',
    TRUE
FROM item i
JOIN campus c ON c.id = i.campus_id
WHERE c.sigla = 'PAR'
AND i.nome IN (
    'Vestido vermelho',
    'Chapéu preto',
    'Bengala cenográfica',
    'Painel de madeira'
)
ON CONFLICT DO NOTHING;

COMMIT;