
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Professor } from '../models/professor';
import { API_URL } from '../config/api.config';

@Injectable({
    providedIn: 'root'
})
export class ProfessorService {

    constructor(
        private http: HttpClient
    ) {}

    listar(): Observable<Professor[]> {

        return this.http.get<Professor[]>(
            `${API_URL}/professores`
        );
    }
}
