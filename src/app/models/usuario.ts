export type Papel = 'ALUNO' | 'PROFESSOR' | 'SERVIDOR' | 'BOLSISTA' | 'RESPONSAVEL';
export interface Usuario {
 id: number; nome: string; matricula: string; email: string; telefone: string | null;
 tipo: Papel; campusId: number; campus: string; papelNuarte: Papel | null;
 papeis: Papel[]; receberEmail: boolean; receberSms: boolean;
}
