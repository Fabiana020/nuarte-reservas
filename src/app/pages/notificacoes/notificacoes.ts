import { AuthService } from '../../services/auth.service';

import {
    Component, inject,
    ChangeDetectorRef
} from '@angular/core';

import { DatePipe } from '@angular/common';

import { RouterLink } from '@angular/router';

import {
    Notificacao
} from '../../models/notificacao';

import {
    NotificacaoService
} from '../../services/notificacao.service';

@Component({

    selector: 'app-notificacoes',

    imports: [
        DatePipe,
        RouterLink
    ],

    templateUrl: './notificacoes.html',

    styleUrl: './notificacoes.css'
})
export class Notificacoes {
    auth = inject(AuthService);

    notificacoes: Notificacao[] = [];

    filtro: 'TODAS' | 'NAO_LIDAS' = 'TODAS';

    carregando = true;

    processando = false;

    erro = '';

    erroListagem = '';

    constructor(
        private notificacaoService: NotificacaoService,
        private cdr: ChangeDetectorRef
    ) {

        this.carregarNotificacoes();
    }

    get naoLidas(): number {

        return this.notificacoes.filter(
            notificacao => !notificacao.lida
        ).length;
    }

    get notificacoesFiltradas(): Notificacao[] {

        if (this.filtro === 'NAO_LIDAS') {

            return this.notificacoes.filter(
                notificacao => !notificacao.lida
            );
        }

        return this.notificacoes;
    }

    alterarFiltro(
        filtro: 'TODAS' | 'NAO_LIDAS'
    ): void {

        this.filtro = filtro;
    }

    carregarNotificacoes(): void {

        if (this.processando) {
            return;
        }

        this.carregando = true;

        this.erroListagem = '';

        this.notificacaoService.listar()
            .subscribe({

                next: notificacoes => {

                    this.notificacoes = notificacoes;

                    this.carregando = false;

                    this.notificacaoService
                        .atualizarContador();

                    this.cdr.markForCheck();
                },

                error: erro => {

                    console.error(erro);

                    this.erroListagem =
                        erro.error?.mensagem ||
                        'Não foi possível carregar as notificações.';

                    this.carregando = false;

                    this.cdr.markForCheck();
                }
            });
    }

    marcarComoLida(
        notificacao: Notificacao
    ): void {

        if (
            notificacao.lida ||
            this.processando ||
            this.carregando
        ) {
            return;
        }

        this.processando = true;

        this.erro = '';

        this.notificacaoService
            .marcarComoLida(notificacao.id)
            .subscribe({

                next: resposta => {

                    notificacao.lida = true;

                    notificacao.lidoEm =
                        resposta.notificacao.lidoEm;

                    this.processando = false;

                    this.cdr.markForCheck();
                },

                error: erro => {

                    this.erro =
                        erro.error?.mensagem ||
                        'Não foi possível marcar a notificação como lida.';

                    this.processando = false;

                    this.cdr.markForCheck();
                }
            });
    }

    marcarTodasComoLidas(): void {

        if (
            this.processando ||
            this.carregando ||
            this.naoLidas === 0
        ) {
            return;
        }

        this.processando = true;

        this.erro = '';

        this.notificacaoService
            .marcarTodasComoLidas()
            .subscribe({

                next: () => {

                    this.processando = false;

                    this.carregarNotificacoes();

                    this.cdr.markForCheck();
                },

                error: erro => {

                    this.erro =
                        erro.error?.mensagem ||
                        'Não foi possível atualizar as notificações.';

                    this.processando = false;

                    this.cdr.markForCheck();
                }
            });
    }
}
