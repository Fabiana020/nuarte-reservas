
import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import {
    Bolsista,
    AlunoElegivel
} from '../models/bolsista';

import { API_URL } from '../config/api.config';

@Injectable({
    providedIn: 'root'
})
export class BolsistaService {

    private url = `${API_URL}/bolsistas`;

    constructor(
        private http: HttpClient
    ) {}

    listar(): Observable<Bolsista[]> {

        return this.http.get<Bolsista[]>(
            this.url
        );
    }

    listarElegiveis(): Observable<AlunoElegivel[]> {

        return this.http.get<AlunoElegivel[]>(
            `${this.url}/elegiveis`
        );
    }

    adicionar(alunoId: number): Observable<any> {

        return this.http.post(
            this.url,
            {
                
                alunoId
            }
        );
    }

    encerrar(vinculoId: number): Observable<any> {

        return this.http.patch(
            `${this.url}/${vinculoId}/encerrar`,
            {
                }
        );
    }
}
