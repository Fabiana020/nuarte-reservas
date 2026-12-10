
import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import { FotoItem } from '../models/foto-item';

import { API_URL } from '../config/api.config';

import {
    USUARIOS_TESTE
} from '../config/usuario-teste.config';

@Injectable({
    providedIn: 'root'
})
export class FotoItemService {

    private usuarioId =
        USUARIOS_TESTE.bolsistaId;

    constructor(
        private http: HttpClient
    ) {}

    private url(itemId: number): string {

        return `${API_URL}/itens/${itemId}/fotos`;
    }

    // Listagem pública

    listar(itemId: number): Observable<FotoItem[]> {

        return this.http.get<FotoItem[]>(
            this.url(itemId)
        );
    }

    // Listagem administrativa

    listarGerenciamento(
        itemId: number
    ): Observable<FotoItem[]> {

        return this.http.get<FotoItem[]>(
            `${this.url(itemId)}/gerenciamento`,
            {
                params: {
                    usuarioId: this.usuarioId
                }
            }
        );
    }

    // Upload

    adicionar(
        itemId: number,
        arquivo: File
    ): Observable<any> {

        const formulario = new FormData();

        formulario.append(
            'usuarioId',
            String(this.usuarioId)
        );

        formulario.append(
            'foto',
            arquivo
        );

        return this.http.post(
            this.url(itemId),
            formulario
        );
    }

    // Alterar fotografia principal

    definirPrincipal(
        itemId: number,
        fotoId: number
    ): Observable<any> {

        return this.http.patch(
            `${this.url(itemId)}/${fotoId}/principal`,
            {
                usuarioId: this.usuarioId
            }
        );
    }

    // Excluir fotografia

    excluir(
        itemId: number,
        fotoId: number
    ): Observable<any> {

        return this.http.delete(
            `${this.url(itemId)}/${fotoId}`,
            {
                body: {
                    usuarioId: this.usuarioId
                }
            }
        );
    }
}
