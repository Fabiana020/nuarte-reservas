
import { Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import { Emprestimo } from '../models/emprestimo';

import { API_URL } from '../config/api.config';

import {
  USUARIOS_TESTE
} from '../config/usuario-teste.config';

@Injectable({
  providedIn: 'root'
})
export class EmprestimoService {

  constructor(
    private http: HttpClient
  ) {}

  // ==========================================
  // LISTAR EMPRÉSTIMOS
  // ==========================================

  listarEmprestimos(): Observable<Emprestimo[]> {

    return this.http.get<Emprestimo[]>(
      `${API_URL}/emprestimos`
    );
  }

  // ==========================================
  // REGISTRAR RETIRADA
  // ==========================================

  registrarRetirada(
    solicitacaoId: number
  ): Observable<any> {

    return this.http.post(
      `${API_URL}/emprestimos`,
      {
        solicitacaoId,

        usuarioId: USUARIOS_TESTE.bolsistaId
      }
    );
  }

  // ==========================================
  // REGISTRAR DEVOLUÇÃO
  // ==========================================

  devolverItem(
    emprestimoId: number,
    itemId: number,
    observacao: string = ''
  ): Observable<any> {

    return this.http.patch(
      `${API_URL}/emprestimos/${emprestimoId}/itens/${itemId}/devolver`,
      {
        usuarioId: USUARIOS_TESTE.bolsistaId,

        observacao
      }
    );
  }
}
