import { Item } from './item';

export interface ItemEmprestimo {

  id: number;

  item: Item;

  dataRetirada: Date | string;

  dataDevolucao?: Date | string | null;

  devolvido: boolean;

  observacaoDevolucao?: string | null;

  devolucaoRegistradaPor?: string | null;

}