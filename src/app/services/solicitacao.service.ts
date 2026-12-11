import { AuthService } from './auth.service';
import { Injectable } from '@angular/core';
import { Item } from '../models/item';
import { Solicitacao } from '../models/solicitacao';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { API_URL } from '../config/api.config';
@Injectable({
  providedIn: 'root'
})
export class SolicitacaoService {

  private itensSelecionados: Item[] = [];
  constructor(private http: HttpClient, private auth: AuthService) {
    this.auth.sessaoAlterada.subscribe(() => this.limpar());
  }
  adicionarItem(item: Item): void {
    if (this.auth.temPapel('ALUNO') && !this.itensSelecionados.some(i => i.id === item.id)) this.itensSelecionados.push(item);
  }
  removerItem(id: number): void { this.itensSelecionados = this.itensSelecionados.filter(i => i.id !== id); }
  listarItens(): Item[] { return this.itensSelecionados; }
  limpar(): void { this.itensSelecionados = []; }

// ==========================================
// COMUNICAÇÃO COM A API
// ==========================================

criarSolicitacaoApi(
    finalidade: string,
    professorId: number
): Observable<any> {

    const dados = {
        

        professorId,

        finalidade,

        itens: this.listarItens().map(
            item => item.id
        )
    };

    return this.http.post(
        `${API_URL}/solicitacoes`,
        dados
    ).pipe(
        tap(() => this.limpar())
    );
}

// ==========================================
// CONSULTAS
// ==========================================

listarPorAlunoApi(): Observable<Solicitacao[]> {

    return this.http.get<Solicitacao[]>(
        `${API_URL}/solicitacoes/aluno/${this.auth.usuario()?.id}`
    );
}

listarPorProfessorApi(): Observable<Solicitacao[]> {

    return this.http.get<Solicitacao[]>(
        `${API_URL}/solicitacoes/professor/${this.auth.usuario()?.id}`
    );
}

listarNuarteApi(): Observable<Solicitacao[]> {

    return this.http.get<Solicitacao[]>(
        `${API_URL}/solicitacoes/nuarte`
    );
}

listarAprovadasApi(): Observable<Solicitacao[]> {

    return this.http.get<Solicitacao[]>(
        `${API_URL}/solicitacoes/aprovadas`
    );
}

// ==========================================
// AVALIAÇÃO DO PROFESSOR
// ==========================================

avaliarProfessorApi(
    id: number,
    decisao: 'DEFERIR' | 'INDEFERIR',
    observacao: string = ''
): Observable<any> {

    return this.http.patch(
        `${API_URL}/solicitacoes/${id}/professor`,
        {
            
            decisao,
            observacao
        }
    );
}

// ==========================================
// AVALIAÇÃO DO NUARTE
// ==========================================

avaliarNuarteApi(
    id: number,
    decisao: 'APROVAR' | 'NEGAR',
    observacao: string = ''
): Observable<any> {

    return this.http.patch(
        `${API_URL}/solicitacoes/${id}/nuarte`,
        {
            
            decisao,
            observacao
        }
    );
}
}