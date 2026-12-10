import { Injectable } from '@angular/core';
import { Item } from '../models/item';
import { Solicitacao } from '../models/solicitacao';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { API_URL } from '../config/api.config';
import { USUARIOS_TESTE } from '../config/usuario-teste.config';

@Injectable({
  providedIn: 'root'
})
export class SolicitacaoService {

  private chaveItens = 'itensSolicitacao';
  private chaveSolicitacoes = 'solicitacoes';

  private itensSelecionados: Item[] = this.carregarItens();
  private solicitacoes: Solicitacao[] = this.carregarSolicitacoes();

  constructor(
    private http: HttpClient
  ) {}

  adicionarItem(item: Item): void {
    const jaExiste = this.itensSelecionados.some(
      itemSelecionado => itemSelecionado.id === item.id
    );

    if (!jaExiste) {
      this.itensSelecionados.push(item);
      this.salvarItens();
    }
  }

  removerItem(id: number): void {
    this.itensSelecionados =
      this.itensSelecionados.filter(item => item.id !== id);

    this.salvarItens();
  }

  listarItens(): Item[] {
    return this.itensSelecionados;
  }

  limpar(): void {
    this.itensSelecionados = [];
    this.salvarItens();
  }

  criarSolicitacao(
    finalidade: string,
    professor: string
  ): Solicitacao {

    const novaSolicitacao: Solicitacao = {
      id: Date.now(),
      itens: [...this.itensSelecionados],
      finalidade,
      professor,
      status: 'AGUARDANDO_PROFESSOR',
      dataSolicitacao: new Date()
    };

    this.solicitacoes.push(novaSolicitacao);
    this.salvarSolicitacoes();

    this.limpar();

    return novaSolicitacao;
  }

  listarSolicitacoes(): Solicitacao[] {
    return this.solicitacoes;
  }

  private salvarItens(): void {
    localStorage.setItem(
      this.chaveItens,
      JSON.stringify(this.itensSelecionados)
    );
  }

  private carregarItens(): Item[] {
    const dados = localStorage.getItem(this.chaveItens);

    if (dados) {
      return JSON.parse(dados);
    }

    return [];
  }

  private salvarSolicitacoes(): void {
    localStorage.setItem(
      this.chaveSolicitacoes,
      JSON.stringify(this.solicitacoes)
    );
  }

  private carregarSolicitacoes(): Solicitacao[] {
    const dados = localStorage.getItem(this.chaveSolicitacoes);

    if (dados) {
      return JSON.parse(dados);
    }

    return [];
  }

  deferirSolicitacao(id: number): void {
  const solicitacao = this.solicitacoes.find(
    solicitacao => solicitacao.id === id
  );

  if (solicitacao) {
    solicitacao.status = 'AGUARDANDO_NUARTE';
    this.salvarSolicitacoes();
  }
  }

  indeferirSolicitacao(
    id: number,
    observacao: string
  ): void {

    const solicitacao = this.solicitacoes.find(
      solicitacao => solicitacao.id === id
    );

    if (solicitacao) {
      solicitacao.status = 'INDEFERIDA_PROFESSOR';
      solicitacao.observacaoProfessor = observacao;

      this.salvarSolicitacoes();
    }
  }

  aprovarSolicitacaoNuarte(id: number): void {
    const solicitacao = this.solicitacoes.find(
      solicitacao => solicitacao.id === id
    );
    
    if (solicitacao) {
      solicitacao.status = 'APROVADA';
      
      this.salvarSolicitacoes();
    }
  }

  negarSolicitacaoNuarte(
    id: number,
    observacao: string
  ): void {
    
    const solicitacao = this.solicitacoes.find(
      solicitacao => solicitacao.id === id
    );
    
    if (solicitacao) {
      solicitacao.status = 'NEGADA_NUARTE';
      solicitacao.observacaoNuarte = observacao;

      this.salvarSolicitacoes();
    }
  }

  marcarComoEmprestada(id: number): void {

  const solicitacao = this.solicitacoes.find(
    solicitacao => solicitacao.id === id
  );

  if (solicitacao) {
    solicitacao.status = 'EMPRESTADA';
    this.salvarSolicitacoes();
  }
}

finalizarSolicitacao(id: number): void {

  const solicitacao = this.solicitacoes.find(
    solicitacao => solicitacao.id === id
  );

  if (solicitacao) {
    solicitacao.status = 'FINALIZADA';
    this.salvarSolicitacoes();
  }
}

// ==========================================
// COMUNICAÇÃO COM A API
// ==========================================

criarSolicitacaoApi(
    finalidade: string,
    professorId: number
): Observable<any> {

    const dados = {
        alunoId: USUARIOS_TESTE.alunoId,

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
        `${API_URL}/solicitacoes/aluno/${USUARIOS_TESTE.alunoId}`
    );
}

listarPorProfessorApi(): Observable<Solicitacao[]> {

    return this.http.get<Solicitacao[]>(
        `${API_URL}/solicitacoes/professor/${USUARIOS_TESTE.professorId}`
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
            professorId: USUARIOS_TESTE.professorId,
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
            usuarioId: USUARIOS_TESTE.bolsistaId,
            decisao,
            observacao
        }
    );
}
}