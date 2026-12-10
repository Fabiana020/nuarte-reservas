
import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import {
    Observable,
    BehaviorSubject,
    tap
} from 'rxjs';

import { Notificacao } from '../models/notificacao';

import { API_URL } from '../config/api.config';

import {
    USUARIOS_TESTE
} from '../config/usuario-teste.config';

@Injectable({
    providedIn: 'root'
})
export class NotificacaoService {

    private url = `${API_URL}/notificacoes`;

    private usuarioId =
        USUARIOS_TESTE.alunoId;

    private contador =
        new BehaviorSubject<number>(0);

    readonly naoLidas$ =
        this.contador.asObservable();

    constructor(
        private http: HttpClient
    ) {}

    listar(): Observable<Notificacao[]> {

        return this.http.get<Notificacao[]>(
            this.url,
            {
                params: {
                    usuarioId: this.usuarioId
                }
            }
        );
    }

    contarNaoLidas(): Observable<{ total: number }> {

        return this.http.get<{ total: number }>(
            `${this.url}/nao-lidas`,
            {
                params: {
                    usuarioId: this.usuarioId
                }
            }
        ).pipe(

            tap(resposta => {

                this.contador.next(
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
                usuarioId: this.usuarioId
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
                usuarioId: this.usuarioId
            }

        ).pipe(

            tap(() => {

                this.atualizarContador();
            })
        );
    }
}
