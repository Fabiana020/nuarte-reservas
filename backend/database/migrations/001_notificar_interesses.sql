
CREATE OR REPLACE FUNCTION notificar_item_disponivel()

RETURNS TRIGGER

LANGUAGE plpgsql

AS $$

BEGIN

    IF NEW.ativo = TRUE

       AND NEW.status = 'DISPONIVEL'

       AND (

           OLD.ativo = FALSE

           OR OLD.status <> 'DISPONIVEL'
       )

    THEN

        WITH interesses_notificados AS (

            UPDATE lista_interesse li

            SET

                ativo = FALSE,

                notificado_em = NOW()

            FROM usuario u

            WHERE li.item_id = NEW.id

              AND li.ativo = TRUE

              AND u.id = li.usuario_id

              AND u.ativo = TRUE

              AND u.campus_id = NEW.campus_id

            RETURNING li.usuario_id

        )

        INSERT INTO notificacao (

            usuario_id,

            item_id,

            titulo,

            mensagem
        )

        SELECT

            usuario_id,

            NEW.id,

            'Item disponível',

            'O item "' || NEW.nome ||
            '" voltou a ficar disponível para solicitação.'

        FROM interesses_notificados;

    END IF;

    RETURN NEW;

END;

$$;


DROP TRIGGER IF EXISTS
    trg_notificar_item_disponivel
ON item;


CREATE TRIGGER trg_notificar_item_disponivel

AFTER UPDATE OF status, ativo

ON item

FOR EACH ROW

EXECUTE FUNCTION notificar_item_disponivel();
