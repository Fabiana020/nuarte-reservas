import { ItemEmprestimo } from './item-emprestimo';

export interface Emprestimo {

  id: number;

  solicitacaoId: number;

  status: 'EMPRESTADA' | 'FINALIZADA';

  aluno: string;

  professor: string;

  registradoPor: string;

  dataCriacao: Date | string;

  itens: ItemEmprestimo[];

}