
import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import {
    ItemGerenciamento,
    DadosItem
} from '../models/item-gerenciamento';

import { API_URL } from '../config/api.config';

@Injectable({
    providedIn: 'root'
})
export class GerenciamentoItemService {

    private url =
        `${API_URL}/gerenciamento/itens`;

    constructor(
        private http: HttpClient
    ) {}

    listar(): Observable<ItemGerenciamento[]> {

        return this.http.get<ItemGerenciamento[]>(
            this.url
        );
    }

    criar(dados: DadosItem): Observable<any> {

        return this.http.post(
            this.url,
            {
                
                ...dados
            }
        );
    }

    editar(
        id: number,
        dados: DadosItem
    ): Observable<any> {

        return this.http.put(
            `${this.url}/${id}`,
            {
                
                ...dados
            }
        );
    }

    alterarStatus(
        id: number,
        status: 'DISPONIVEL' | 'MANUTENCAO'
    ): Observable<any> {

        return this.http.patch(
            `${this.url}/${id}/status`,
            {
                
                status
            }
        );
    }

    alterarSituacao(
        id: number,
        ativo: boolean
    ): Observable<any> {

        return this.http.patch(
            `${this.url}/${id}/situacao`,
            {
                
                ativo
            }
        );
    }

    excluir(id: number): Observable<any> {

        return this.http.delete(
            `${this.url}/${id}`,
            {
                body: {
                    }
            }
        );
    }
}
