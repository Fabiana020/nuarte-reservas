
import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import {
    Bolsista,
    AlunoElegivel
} from '../models/bolsista';

import { API_URL } from '../config/api.config';

import {
    USUARIOS_TESTE
} from '../config/usuario-teste.config';

@Injectable({
    providedIn: 'root'
})
export class BolsistaService {

    private url = `${API_URL}/bolsistas`;

    private usuarioId =
        USUARIOS_TESTE.responsavelId;

    constructor(
        private http: HttpClient
    ) {}

    listar(): Observable<Bolsista[]> {

        return this.http.get<Bolsista[]>(
            this.url,
            {
                params: {
                    usuarioId: this.usuarioId
                }
            }
        );
    }

    listarElegiveis(): Observable<AlunoElegivel[]> {

        return this.http.get<AlunoElegivel[]>(
            `${this.url}/elegiveis`,
            {
                params: {
                    usuarioId: this.usuarioId
                }
            }
        );
    }

    adicionar(alunoId: number): Observable<any> {

        return this.http.post(
            this.url,
            {
                usuarioId: this.usuarioId,
                alunoId
            }
        );
    }

    encerrar(vinculoId: number): Observable<any> {

        return this.http.patch(
            `${this.url}/${vinculoId}/encerrar`,
            {
                usuarioId: this.usuarioId
            }
        );
    }
}
