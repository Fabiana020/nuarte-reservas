
import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import { Interesse } from '../models/interesse';

import { API_URL } from '../config/api.config';

@Injectable({
    providedIn: 'root'
})
export class InteresseService {

    private url = `${API_URL}/interesses`;

    constructor(
        private http: HttpClient
    ) {}

    listar(): Observable<Interesse[]> {

        return this.http.get<Interesse[]>(
            this.url
        );
    }

    adicionar(itemId: number): Observable<any> {

        return this.http.post(
            this.url,
            {
                
                itemId
            }
        );
    }

    cancelar(interesseId: number): Observable<any> {

        return this.http.patch(
            `${this.url}/${interesseId}/cancelar`,
            {
                }
        );
    }
}
