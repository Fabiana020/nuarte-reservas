
BEGIN;

-- ==========================================
-- FUNÇÃO AUXILIAR DE NOTIFICAÇÃO
-- ==========================================

CREATE OR REPLACE FUNCTION criar_notificacao(

    p_usuario_id INTEGER,

    p_solicitacao_id INTEGER,

    p_item_id INTEGER,

    p_titulo TEXT,

    p_mensagem TEXT

)

RETURNS VOID

LANGUAGE plpgsql

AS $$

BEGIN

    INSERT INTO notificacao (

        usuario_id,

        solicitacao_id,

        item_id,

        titulo,

        mensagem

    )

    SELECT

        u.id,

        p_solicitacao_id,

        p_item_id,

        p_titulo,

        p_mensagem

    FROM usuario u

    WHERE u.id = p_usuario_id

      AND u.ativo = TRUE;

END;

$$;


-- ==========================================
-- NOTIFICAR NOVA SOLICITAÇÃO
-- ==========================================

CREATE OR REPLACE FUNCTION notificar_nova_solicitacao()

RETURNS TRIGGER

LANGUAGE plpgsql

AS $$

BEGIN

    PERFORM criar_notificacao(

        NEW.professor_id,

        NEW.id,

        NULL,

        'Nova solicitação',

        'Você recebeu uma nova solicitação de empréstimo para avaliação.'

    );

    RETURN NEW;

END;

$$;


DROP TRIGGER IF EXISTS
    trg_notificar_nova_solicitacao
ON solicitacao;


CREATE TRIGGER trg_notificar_nova_solicitacao

AFTER INSERT

ON solicitacao

FOR EACH ROW

EXECUTE FUNCTION notificar_nova_solicitacao();


-- ==========================================
-- NOTIFICAR ALTERAÇÕES DE STATUS
-- ==========================================

CREATE OR REPLACE FUNCTION notificar_status_solicitacao()

RETURNS TRIGGER

LANGUAGE plpgsql

AS $$

DECLARE

    membro RECORD;

    titulo TEXT;

    mensagem TEXT;

    avisar_professor BOOLEAN := FALSE;

BEGIN

    IF OLD.status = NEW.status THEN

        RETURN NEW;

    END IF;

    CASE NEW.status

        WHEN 'AGUARDANDO_NUARTE' THEN

            titulo := 'Solicitação deferida';

            mensagem :=
                'Sua solicitação foi deferida pelo professor e encaminhada ao NUARTE.';

            FOR membro IN

                SELECT DISTINCT u.id

                FROM vinculo_nuarte v

                JOIN usuario u
                    ON u.id = v.usuario_id

                WHERE v.campus_id = NEW.campus_id

                  AND u.campus_id = NEW.campus_id

                  AND v.ativo = TRUE

                  AND u.ativo = TRUE

                  AND v.papel IN (
                      'BOLSISTA',
                      'RESPONSAVEL'
                  )

                  AND u.id <> NEW.aluno_id

            LOOP

                PERFORM criar_notificacao(

                    membro.id,

                    NEW.id,

                    NULL,

                    'Solicitação aguardando avaliação',

                    'Uma solicitação foi deferida pelo professor e aguarda avaliação do NUARTE.'

                );

            END LOOP;


        WHEN 'INDEFERIDA_PROFESSOR' THEN

            titulo := 'Solicitação indeferida';

            mensagem :=
                'Sua solicitação foi indeferida pelo professor. Motivo: ' ||

                COALESCE(
                    NEW.observacao_professor,
                    'Não informado.'
                );


        WHEN 'APROVADA' THEN

            titulo := 'Solicitação aprovada';

            mensagem :=
                'A solicitação foi aprovada pelo NUARTE. Os itens estão reservados para retirada.';

            avisar_professor := TRUE;


        WHEN 'NEGADA_NUARTE' THEN

            titulo := 'Solicitação negada';

            mensagem :=
                'A solicitação foi negada pelo NUARTE. Motivo: ' ||

                COALESCE(
                    NEW.observacao_nuarte,
                    'Não informado.'
                );

            avisar_professor := TRUE;


        WHEN 'EMPRESTADA' THEN

            titulo := 'Retirada registrada';

            mensagem :=
                'A retirada dos itens da solicitação foi registrada pelo NUARTE.';

            avisar_professor := TRUE;


        WHEN 'FINALIZADA' THEN

            titulo := 'Devolução concluída';

            mensagem :=
                'Todos os itens da solicitação foram devolvidos. O empréstimo foi finalizado.';

            avisar_professor := TRUE;


        WHEN 'CANCELADA' THEN

            titulo := 'Solicitação cancelada';

            mensagem :=
                'A solicitação foi cancelada.';

            avisar_professor := TRUE;


        ELSE

            RETURN NEW;

    END CASE;


    PERFORM criar_notificacao(

        NEW.aluno_id,

        NEW.id,

        NULL,

        titulo,

        mensagem

    );


    IF avisar_professor

       AND NEW.professor_id <> NEW.aluno_id

    THEN

        PERFORM criar_notificacao(

            NEW.professor_id,

            NEW.id,

            NULL,

            titulo,

            mensagem

        );

    END IF;


    RETURN NEW;

END;

$$;


DROP TRIGGER IF EXISTS
    trg_notificar_status_solicitacao
ON solicitacao;


CREATE TRIGGER trg_notificar_status_solicitacao

AFTER UPDATE OF status

ON solicitacao

FOR EACH ROW

EXECUTE FUNCTION notificar_status_solicitacao();


-- ==========================================
-- NOTIFICAR DEVOLUÇÃO PARCIAL
-- ==========================================

CREATE OR REPLACE FUNCTION notificar_devolucao_parcial()

RETURNS TRIGGER

LANGUAGE plpgsql

AS $$

DECLARE

    dados RECORD;

    pendentes INTEGER;

BEGIN

    IF OLD.devolvido = FALSE

       AND NEW.devolvido = TRUE

    THEN

        SELECT

            s.id AS solicitacao_id,

            s.aluno_id,

            i.nome AS item_nome

        INTO dados

        FROM emprestimo e

        JOIN solicitacao s
            ON s.id = e.solicitacao_id

        JOIN item i
            ON i.id = NEW.item_id

        WHERE e.id = NEW.emprestimo_id;


        SELECT COUNT(*)

        INTO pendentes

        FROM item_emprestimo

        WHERE emprestimo_id = NEW.emprestimo_id

          AND devolvido = FALSE;


        IF pendentes > 0 THEN

            PERFORM criar_notificacao(

                dados.aluno_id,

                dados.solicitacao_id,

                NEW.item_id,

                'Devolução parcial registrada',

                'O item "' ||

                dados.item_nome ||

                '" foi devolvido. Ainda existem ' ||

                pendentes ||

                ' item(ns) pendente(s).'

            );

        END IF;

    END IF;

    RETURN NEW;

END;

$$;


DROP TRIGGER IF EXISTS
    trg_notificar_devolucao_parcial
ON item_emprestimo;


CREATE TRIGGER trg_notificar_devolucao_parcial

AFTER UPDATE OF devolvido

ON item_emprestimo

FOR EACH ROW

EXECUTE FUNCTION notificar_devolucao_parcial();

COMMIT;
