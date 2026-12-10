import { Item } from './item';

export type StatusSolicitacao =
    | 'AGUARDANDO_PROFESSOR'
    | 'INDEFERIDA_PROFESSOR'
    | 'AGUARDANDO_NUARTE'
    | 'NEGADA_NUARTE'
    | 'APROVADA'
    | 'EMPRESTADA'
    | 'FINALIZADA'
    | 'CANCELADA';

export interface Solicitacao {

    id: number;

    alunoId?: number;
    aluno?: string;

    professorId?: number;
    professor: string;

    itens: Item[];

    finalidade: string;

    status: StatusSolicitacao;

    dataSolicitacao: Date | string;

    observacaoProfessor?: string | null;

    observacaoNuarte?: string | null;
}