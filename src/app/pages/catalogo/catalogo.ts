import { Component, ChangeDetectorRef } from '@angular/core';
import { ItemService } from '../../services/item.service';
import { Item } from '../../models/item';
import { ItemCard } from '../../components/item-card/item-card';

@Component({
  selector: 'app-catalogo',
  imports: [ItemCard],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.css'
})
export class Catalogo {

  itens: Item[] = [];
  carregando = true;
  erro = '';

  constructor(
    private itemService: ItemService,
    private cdr: ChangeDetectorRef
  ) {
    this.carregarItens();
  }

  carregarItens(): void {
    this.carregando = true;
    this.erro = '';

    this.itemService.listarApi().subscribe({
      next: (itens) => {
        this.itens = itens;
        this.carregando = false;

        this.cdr.markForCheck();
      },

      error: (erro) => {
        console.error('Erro ao carregar catálogo:', erro);

        this.erro = 'Não foi possível carregar o catálogo.';
        this.carregando = false;

        this.cdr.markForCheck();
      }
    });
  }
}