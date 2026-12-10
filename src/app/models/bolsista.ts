
export interface Bolsista {

    id: number;

    usuarioId: number;

    nome: string;

    matricula: string;

    email: string;

    ativo: boolean;

    usuarioAtivo: boolean;

    adicionadoEm: string;

    adicionadoPor: string | null;

    encerradoEm: string | null;

    encerradoPor: string | null;
}

export interface AlunoElegivel {

    id: number;

    nome: string;

    matricula: string;
}
