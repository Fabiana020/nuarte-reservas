
import {
    Component,
    Input,
    OnChanges,
    OnDestroy,
    ChangeDetectorRef
} from '@angular/core';

import { Subscription } from 'rxjs';

import { FotoItem } from '../../models/foto-item';

import {
    FotoItemService
} from '../../services/foto-item.service';

@Component({
    selector: 'app-galeria-item',
    imports: [],
    templateUrl: './galeria-item.html',
    styleUrl: './galeria-item.css'
})
export class GaleriaItem implements OnChanges, OnDestroy {

    @Input({ required: true })
    itemId!: number;

    @Input()
    nome = '';

    @Input()
    imagemPadrao = 'https://placehold.co/400x500';

    fotos: FotoItem[] = [];

    indiceAtual = 0;

    carregando = false;

    erro = '';

    private inscricao?: Subscription;

    constructor(
        private fotoService: FotoItemService,
        private cdr: ChangeDetectorRef
    ) {}

    ngOnChanges(): void {

        this.carregarFotos();
    }

    ngOnDestroy(): void {

        this.inscricao?.unsubscribe();
    }

    carregarFotos(): void {

        this.inscricao?.unsubscribe();

        this.fotos = [];

        this.indiceAtual = 0;

        this.erro = '';

        this.carregando = true;

        this.inscricao = this.fotoService
            .listar(this.itemId)
            .subscribe({

                next: (fotos) => {

                    this.fotos = [...fotos].sort(
                        (a, b) =>
                            Number(b.principal) -
                            Number(a.principal) ||
                            a.id - b.id
                    );

                    this.indiceAtual = 0;

                    this.carregando = false;

                    this.cdr.markForCheck();
                },

                error: (erro) => {

                    console.error(erro);

                    this.erro =
                        'Não foi possível carregar todas as fotografias.';

                    this.carregando = false;

                    this.cdr.markForCheck();
                }
            });
    }

    get imagemAtual(): string {

        return this.fotos[this.indiceAtual]?.url
            || this.imagemPadrao;
    }

    selecionarFoto(indice: number): void {

        if (
            indice >= 0 &&
            indice < this.fotos.length
        ) {

            this.indiceAtual = indice;
        }
    }

    anterior(): void {

        if (this.fotos.length < 2) {
            return;
        }

        this.indiceAtual = (
            this.indiceAtual - 1 +
            this.fotos.length
        ) % this.fotos.length;
    }

    proxima(): void {

        if (this.fotos.length < 2) {
            return;
        }

        this.indiceAtual = (
            this.indiceAtual + 1
        ) % this.fotos.length;
    }
}
