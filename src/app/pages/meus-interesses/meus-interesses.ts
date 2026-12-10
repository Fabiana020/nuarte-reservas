
import {
    Component,
    ChangeDetectorRef
} from '@angular/core';

import { DatePipe } from '@angular/common';

import { RouterLink } from '@angular/router';

import { Interesse } from '../../models/interesse';

import {
    InteresseService
} from '../../services/interesse.service';

@Component({
    selector: 'app-meus-interesses',

    imports: [
        DatePipe,
        RouterLink
    ],

    templateUrl: './meus-interesses.html',

    styleUrl: './meus-interesses.css'
})
export class MeusInteresses {

    interesses: Interesse[] = [];

    carregando = true;

    processando = false;

    erro = '';

    erroListagem = '';

    sucesso = '';

    constructor(
        private interesseService: InteresseService,
        private cdr: ChangeDetectorRef
    ) {

        this.carregarInteresses();
    }

    get ativos(): Interesse[] {

        return this.interesses.filter(
            interesse => interesse.ativo
        );
    }

    get historico(): Interesse[] {

        return this.interesses.filter(
            interesse => !interesse.ativo
        );
    }

    carregarInteresses(): void {

        this.carregando = true;

        this.erroListagem = '';

        this.interesseService.listar()
            .subscribe({

                next: (interesses) => {

                    this.interesses = interesses;

                    this.carregando = false;

                    this.cdr.markForCheck();
                },

                error: (erro) => {

                    console.error(erro);

                    this.erroListagem =
                        erro.error?.mensagem ||
                        'Não foi possível carregar seus interesses.';

                    this.carregando = false;

                    this.cdr.markForCheck();
                }
            });
    }

    cancelar(interesse: Interesse): void {

        if (
            this.processando ||
            !interesse.ativo
        ) {
            return;
        }

        if (
            !confirm(
                `Deseja cancelar o interesse em "${interesse.item.nome}"?`
            )
        ) {
            return;
        }

        this.processando = true;

        this.erro = '';

        this.sucesso = '';

        this.interesseService
            .cancelar(interesse.id)
            .subscribe({

                next: (resposta) => {

                    this.sucesso =
                        resposta.mensagem ||
                        'Interesse cancelado!';

                    this.processando = false;

                    this.carregarInteresses();

                    this.cdr.markForCheck();
                },

                error: (erro) => {

                    console.error(erro);

                    this.erro =
                        erro.error?.mensagem ||
                        'Não foi possível cancelar o interesse.';

                    this.processando = false;

                    this.cdr.markForCheck();
                }
            });
    }

    formatarStatus(status: string): string {

        switch (status) {

            case 'DISPONIVEL':
                return 'Disponível';

            case 'RESERVADO':
                return 'Reservado';

            case 'EMPRESTADO':
                return 'Emprestado';

            case 'MANUTENCAO':
                return 'Em manutenção';

            default:
                return status;
        }
    }
}
