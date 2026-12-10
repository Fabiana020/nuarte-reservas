
export interface Notificacao {

    id: number;

    solicitacaoId: number | null;

    itemId: number | null;

    titulo: string;

    mensagem: string;

    lida: boolean;

    criadoEm: string;

    lidoEm: string | null;

    itemAtivo: boolean;
}
