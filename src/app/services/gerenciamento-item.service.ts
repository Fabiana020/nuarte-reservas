
import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import {
    ItemGerenciamento,
    DadosItem
} from '../models/item-gerenciamento';

import { API_URL } from '../config/api.config';

import {
    USUARIOS_TESTE
} from '../config/usuario-teste.config';

@Injectable({
    providedIn: 'root'
})
export class GerenciamentoItemService {

    private url =
        `${API_URL}/gerenciamento/itens`;

    private usuarioId =
        USUARIOS_TESTE.bolsistaId;

    constructor(
        private http: HttpClient
    ) {}

    listar(): Observable<ItemGerenciamento[]> {

        return this.http.get<ItemGerenciamento[]>(
            this.url,
            {
                params: {
                    usuarioId: this.usuarioId
                }
            }
        );
    }

    criar(dados: DadosItem): Observable<any> {

        return this.http.post(
            this.url,
            {
                usuarioId: this.usuarioId,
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
                usuarioId: this.usuarioId,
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
                usuarioId: this.usuarioId,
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
                usuarioId: this.usuarioId,
                ativo
            }
        );
    }

    excluir(id: number): Observable<any> {

        return this.http.delete(
            `${this.url}/${id}`,
            {
                body: {
                    usuarioId: this.usuarioId
                }
            }
        );
    }
}
