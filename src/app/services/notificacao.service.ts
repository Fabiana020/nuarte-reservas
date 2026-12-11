import { AuthService } from './auth.service';

import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import {
    Observable,
    BehaviorSubject,
    tap
} from 'rxjs';

import { Notificacao } from '../models/notificacao';

import { API_URL } from '../config/api.config';

@Injectable({
    providedIn: 'root'
})
export class NotificacaoService {

    private url = `${API_URL}/notificacoes`;

    private contador =
        new BehaviorSubject<number>(0);

    readonly naoLidas$ =
        this.contador.asObservable();

    constructor(
        private http: HttpClient, private auth: AuthService
    ) { this.auth.sessaoAlterada.subscribe(() => this.contador.next(0)); }

    listar(): Observable<Notificacao[]> {

        return this.http.get<Notificacao[]>(
            this.url
        );
    }

    contarNaoLidas(): Observable<{ total: number }> {

        const token = this.auth.token;
        return this.http.get<{ total: number }>(
            `${this.url}/nao-lidas`
        ).pipe(

            tap(resposta => {

                if (token && token === this.auth.token) this.contador.next(
                    resposta.total
                );
            })
        );
    }

    atualizarContador(): void {

        this.contarNaoLidas().subscribe({

            error: erro => {

                console.error(
                    'Erro ao atualizar notificações:',
                    erro
                );
            }
        });
    }

    marcarComoLida(id: number): Observable<any> {

        return this.http.patch(

            `${this.url}/${id}/ler`,

            {
                }

        ).pipe(

            tap(() => {

                this.atualizarContador();
            })
        );
    }

    marcarTodasComoLidas(): Observable<any> {

        return this.http.patch(

            `${this.url}/ler-todas`,

            {
                }

        ).pipe(

            tap(() => {

                this.atualizarContador();
            })
        );
    }
}
