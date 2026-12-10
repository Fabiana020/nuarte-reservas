
import { Item } from './item';

export interface ItemGerenciamento extends Item {

    categoriaId: number;

    ativo: boolean;

    criadoEm: string;

    atualizadoEm: string;
}

export interface DadosItem {

    nome: string;

    descricao: string;

    categoriaId: number;
}
