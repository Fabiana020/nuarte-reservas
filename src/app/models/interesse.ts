
import { Item } from './item';

export interface Interesse {

    id: number;

    ativo: boolean;

    criadoEm: string;

    notificadoEm: string | null;

    itemAtivo: boolean;

    item: Item;
}
