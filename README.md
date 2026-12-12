# NUARTE — Sistema de reservas

Protótipo para o IFRN Campus Parnamirim. Angular 22, Node.js/Express 5 e PostgreSQL. Catálogo, solicitações, avaliação docente e NUARTE, empréstimos, devoluções parciais, interesses, notificações internas e gestão de acervo e vínculos.

## Requisitos

Node.js 24 (versão usada no desenvolvimento: 24.15.0), npm, PostgreSQL e cliente psql. Execute os comandos na raiz salvo indicação contrária. Não publique `.env`, backups ou fotos de teste.

## Instalação limpa de demonstração

Crie um banco novo, por exemplo `nuarte_homologacao`, e um usuário PostgreSQL exclusivo com permissões sobre esse banco. Não execute os scripts de instalação no banco existente. No Git Bash, com psql no PATH:

```sh
psql -h localhost -U postgres -d nuarte_homologacao -f backend/database/instalar.sql
psql -h localhost -U postgres -d nuarte_homologacao -v ON_ERROR_STOP=1 -f backend/database/seed.sql
npm ci
cd backend
npm ci
cp .env.example .env
```

Edite `.env`: DB_NAME deve apontar ao banco novo; informe DB_USER, DB_PASSWORD, DB_HOST e DB_PORT. Gere JWT_SECRET com `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`. Use NODE_ENV=development e AUTH_LOCAL_HABILITADA=true apenas na demonstração. Defina SENHA_TESTE temporariamente (mínimo 12 caracteres, máximo 72 bytes), execute `node scripts/criar-credenciais-teste.js` e retire SENHA_TESTE do arquivo. Contas TESTE001 a TESTE004 são fictícias.

Execute `npm run dev` em backend e `npm start` na raiz em outro terminal. Abra http://localhost:4200.

## Build e homologação local

Na raiz: `npm run build`. Em backend, configure SERVIR_FRONTEND=true e URL_PUBLICA=http://localhost:3000; execute `npm start`. Abra http://localhost:3000. A versão compilada usa /api na mesma origem. O banco e as fotos existentes continuam intactos. Para testar armazenamento separado, configure UPLOAD_DIR com caminho absoluto novo antes de cadastrar fotos.

## Implantação institucional (preparação, não homologada)

Use banco independente vazio e execute somente instalar.sql, sem seed.sql nem script de credenciais fictícias. O script cria 13 tabelas, funções e gatilhos e o campus PAR. Não é uma migration para bancos existentes. Configure NODE_ENV=production, AUTH_LOCAL_HABILITADA=false, JWT_SECRET exclusivo, DB_* e UPLOAD_DIR persistente. Defina URL_PUBLICA vazio para novas URLs relativas de fotos, ou a origem HTTPS definitiva. CORS_ORIGINS aceita origens separadas por vírgula; deixe vazio para mesma origem. SERVIR_FRONTEND é opcional em produção. Compile o Angular e inicie o backend com npm start. Use proxy HTTPS institucional, restrinja acesso direto à porta do Node, configure limites de requisição e supervisão do processo. O proxy deve preservar /api e /uploads. Configure confiança no proxy e rate limiting conforme topologia real antes de exposição pública.

O login local é bloqueado em produção; sem integração SUAP não há login institucional funcional. O primeiro responsável deverá ser provisionado após confirmação da identidade e autorização institucional: criar usuário ativo do campus PAR com matrícula, nome, e-mail e tipo reais, e vínculo ativo RESPONSAVEL em vinculo_nuarte. Não criar credenciais fictícias nem usar IDs presumidos. A equipe institucional deve validar o vínculo e registrar a autoria do provisionamento. Não expor dados reais antes da homologação.

## Variáveis

PORT: porta HTTP; DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME: conexão PostgreSQL; JWT_SECRET: segredo de assinatura (mínimo 64 caracteres); AUTH_LOCAL_HABILITADA: login de demonstração; NODE_ENV: ambiente; URL_PUBLICA: prefixo das novas fotos; UPLOAD_DIR: diretório persistente; CORS_ORIGINS: origens permitidas; SERVIR_FRONTEND: servir build localmente. Alterar URL_PUBLICA em banco existente exige migrar URLs antigas; não faça substituições cegas.

## Backup e restauração

Interrompa escritas (pare o backend) para obter uma cópia consistente do banco e fotos. Em local protegido, execute `pg_dump -h localhost -U postgres -Fc -f nuarte.dump nuarte_homologacao` e copie integralmente UPLOAD_DIR (ou backend/uploads). Guarde também configurações de forma segura, separadas do repositório. Para testar restauração, crie outro banco vazio, execute `pg_restore -h localhost -U postgres --exit-on-error --no-owner -d nuarte_restaurado nuarte.dump`, copie as fotos para outro diretório e aponte um backend de teste para ambos. Verifique catálogo, fotos, históricos e login de demonstração. Não restaure sobre produção. Proteja backups com acesso restrito e política de retenção.

## Limitações

SUAP, e-mail e SMS externos, hospedagem e homologação institucional pendentes. Preferências de comunicação não equivalem a envio externo. JWT de duas horas, sem revogação individual; sessão em sessionStorage, exposta a XSS. Fotos públicas por URL, inclusive de itens desativados; disco e banco não têm transação conjunta. Placeholders externos ainda são utilizados. Rate limiter em memória. Não há garantia de segurança de produção nem auditoria de dependências concluída. Testes manuais locais não substituem homologação institucional.

## Compatibilidade das ferramentas de backup e restauração

As ferramentas `pg_dump` e `pg_restore` devem ser compatíveis com a versão do servidor PostgreSQL utilizado.

Durante a validação do sistema, foi identificada uma incompatibilidade entre o servidor PostgreSQL 19.0 e o executável `pg_dump` 18.6 distribuído com o pgAdmin 4. Essa incompatibilidade impediu a criação do backup.

O problema foi solucionado mediante a execução direta dos utilitários da versão 19 do PostgreSQL pelo terminal.

### Backup do banco de dados

Antes de iniciar o procedimento, interrompa a execução da aplicação para evitar alterações nos dados e nas fotografias durante o backup.

No Git Bash, em um ambiente Windows com PostgreSQL 19 instalado no diretório padrão, execute:

```bash
"/c/Program Files/PostgreSQL/19/bin/pg_dump.exe" \
-h localhost \
-p 5432 \
-U postgres \
-W \
-F c \
-v \
-f "nuarte-backup.backup" \
nuarte_reservas
```

### Restauração do banco de dados

Crie previamente um banco de dados vazio denominado `nuarte_restauracao_teste`.

Execute:

```bash
"/c/Program Files/PostgreSQL/19/bin/pg_restore.exe" \
-h localhost \
-p 5432 \
-U postgres \
-W \
-d nuarte_restauracao_teste \
--exit-on-error \
--single-transaction \
-v \
"nuarte-backup.backup"
```

Após cada operação, execute `echo $?` para verificar o código de saída. O valor zero indica que o comando foi concluído com sucesso.

Os caminhos dos executáveis e dos arquivos de backup devem ser adaptados ao ambiente de instalação.

### Armazenamento de fotografias

O backup do PostgreSQL não inclui os arquivos físicos das fotografias. Portanto, o diretório de uploads também deve ser copiado e armazenado separadamente, mantendo a correspondência com o backup do banco.

Durante a restauração, configure as variáveis `DB_NAME` e `UPLOAD_DIR` para apontar para o banco e o diretório recuperados.

### Validação da recuperação

Após a restauração, devem ser verificadas:

- A existência das 13 tabelas do sistema.
- A correspondência dos registros com o banco original.
- A recuperação dos gatilhos de notificações.
- A disponibilidade das fotografias.
- O funcionamento da autenticação.
- A execução completa do fluxo de solicitação, aprovação, retirada e devolução.

Esses procedimentos foram validados durante os testes do protótipo.

Os arquivos de backup devem ser armazenados em local protegido e não devem ser publicados no repositório de código-fonte.