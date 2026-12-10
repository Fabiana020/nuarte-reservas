
import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import { Interesse } from '../models/interesse';

import { API_URL } from '../config/api.config';

import {
    USUARIOS_TESTE
} from '../config/usuario-teste.config';

@Injectable({
    providedIn: 'root'
})
export class InteresseService {

    private url = `${API_URL}/interesses`;

    private usuarioId =
        USUARIOS_TESTE.alunoId;

    constructor(
        private http: HttpClient
    ) {}

    listar(): Observable<Interesse[]> {

        return this.http.get<Interesse[]>(
            this.url,
            {
                params: {
                    usuarioId: this.usuarioId
                }
            }
        );
    }

    adicionar(itemId: number): Observable<any> {

        return this.http.post(
            this.url,
            {
                usuarioId: this.usuarioId,
                itemId
            }
        );
    }

    cancelar(interesseId: number): Observable<any> {

        return this.http.patch(
            `${this.url}/${interesseId}/cancelar`,
            {
                usuarioId: this.usuarioId
            }
        );
    }
}
