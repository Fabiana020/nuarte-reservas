
import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import { Categoria } from '../models/categoria';

import { API_URL } from '../config/api.config';

import {
    USUARIOS_TESTE
} from '../config/usuario-teste.config';

@Injectable({
    providedIn: 'root'
})
export class CategoriaService {

    private url = `${API_URL}/categorias`;

    constructor(
        private http: HttpClient
    ) {}

    // Listar categorias ativas

    listar(): Observable<Categoria[]> {

        return this.http.get<Categoria[]>(
            this.url
        );
    }

    // Listar todas as categorias

    listarGerenciamento(): Observable<Categoria[]> {

        return this.http.get<Categoria[]>(
            `${this.url}/gerenciamento`,
            {
                params: {
                    usuarioId:
                        USUARIOS_TESTE.bolsistaId
                }
            }
        );
    }

    // Cadastrar categoria

    criar(
        nome: string,
        descricao: string
    ): Observable<any> {

        return this.http.post(
            this.url,
            {
                usuarioId:
                    USUARIOS_TESTE.bolsistaId,

                nome,
                descricao
            }
        );
    }

    // Editar categoria

    editar(
        id: number,
        nome: string,
        descricao: string
    ): Observable<any> {

        return this.http.put(
            `${this.url}/${id}`,
            {
                usuarioId:
                    USUARIOS_TESTE.bolsistaId,

                nome,
                descricao
            }
        );
    }

    // Ativar ou desativar categoria

    alterarSituacao(
        id: number,
        ativo: boolean
    ): Observable<any> {

        return this.http.patch(
            `${this.url}/${id}/situacao`,
            {
                usuarioId:
                    USUARIOS_TESTE.bolsistaId,

                ativo
            }
        );
    }
}
