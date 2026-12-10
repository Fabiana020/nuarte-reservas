
import {
    Component,
    OnInit,
    OnDestroy
} from '@angular/core';

import { AsyncPipe } from '@angular/common';

import { RouterLink } from '@angular/router';

import {
    timer,
    Subscription,
    exhaustMap,
    catchError,
    EMPTY
} from 'rxjs';

import {
    NotificacaoService
} from '../../services/notificacao.service';

@Component({

    selector: 'app-sino-notificacoes',

    imports: [
        AsyncPipe,
        RouterLink
    ],

    templateUrl: './sino-notificacoes.html',

    styleUrl: './sino-notificacoes.css'
})
export class SinoNotificacoes
    implements OnInit, OnDestroy {

    private inscricao?: Subscription;

    constructor(
        private notificacaoService: NotificacaoService
    ) {}

    get naoLidas$() {

        return this.notificacaoService.naoLidas$;
    }

    ngOnInit(): void {

        this.inscricao = timer(
            0,
            30000
        ).pipe(

            exhaustMap(() =>

                this.notificacaoService
                    .contarNaoLidas()
                    .pipe(

                        catchError(erro => {

                            console.error(
                                'Erro ao consultar notificações:',
                                erro
                            );

                            return EMPTY;
                        })
                    )
            )

        ).subscribe();
    }

    ngOnDestroy(): void {

        this.inscricao?.unsubscribe();
    }
}
