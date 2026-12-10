
import {
    Component,
    ChangeDetectorRef
} from '@angular/core';

import { DatePipe } from '@angular/common';

import {
    Solicitacao
} from '../../models/solicitacao';

import {
    SolicitacaoService
} from '../../services/solicitacao.service';

@Component({
    selector: 'app-minhas-solicitacoes',
    imports: [DatePipe],
    templateUrl: './minhas-solicitacoes.html',
    styleUrl: './minhas-solicitacoes.css'
})
export class MinhasSolicitacoes {

    solicitacoes: Solicitacao[] = [];

    carregando = true;

    erro = '';

    constructor(
        private solicitacaoService: SolicitacaoService,
        private cdr: ChangeDetectorRef
    ) {

        this.carregarSolicitacoes();
    }

    carregarSolicitacoes(): void {

        this.carregando = true;

        this.erro = '';

        this.solicitacaoService
            .listarPorAlunoApi()
            .subscribe({

                next: (solicitacoes) => {

                    this.solicitacoes = solicitacoes;

                    this.carregando = false;

                    this.cdr.markForCheck();
                },

                error: (erro) => {

                    console.error(erro);

                    this.erro =
                        'Não foi possível carregar suas solicitações.';

                    this.carregando = false;

                    this.cdr.markForCheck();
                }
            });
    }
}
