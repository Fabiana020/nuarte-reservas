BEGIN;
INSERT INTO campus (nome, sigla) VALUES ('IFRN - Campus Parnamirim', 'PAR') ON CONFLICT (sigla) DO NOTHING;
COMMIT;
