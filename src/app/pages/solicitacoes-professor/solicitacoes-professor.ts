
import {
  Component,
  ChangeDetectorRef
} from '@angular/core';

import { DatePipe } from '@angular/common';

import { Solicitacao } from '../../models/solicitacao';

import {
  SolicitacaoService
} from '../../services/solicitacao.service';

@Component({
  selector: 'app-solicitacoes-professor',
  imports: [DatePipe],
  templateUrl: './solicitacoes-professor.html',
  styleUrl: './solicitacoes-professor.css'
})
export class SolicitacoesProfessor {

  solicitacoes: Solicitacao[] = [];

  carregando = true;

  avaliando = false;

  erro = '';

  constructor(
    private solicitacaoService: SolicitacaoService,
    private cdr: ChangeDetectorRef
  ) {
    this.carregarSolicitacoes();
  }

  // ==========================================
  // CARREGAR SOLICITAÇÕES
  // ==========================================

  carregarSolicitacoes(): void {

    this.carregando = true;
    this.erro = '';

    this.solicitacaoService
      .listarPorProfessorApi()
      .subscribe({

        next: (solicitacoes) => {

          this.solicitacoes = solicitacoes;
          this.carregando = false;

          this.cdr.markForCheck();
        },

        error: (erro) => {

          console.error(erro);

          this.erro =
            'Não foi possível carregar as solicitações.';

          this.carregando = false;

          this.cdr.markForCheck();
        }
      });
  }

  // ==========================================
  // DEFERIR SOLICITAÇÃO
  // ==========================================

  deferir(id: number): void {

    if (this.avaliando) {
      return;
    }

    const confirmar = confirm(
      'Deseja deferir esta solicitação?'
    );

    if (!confirmar) {
      return;
    }

    this.avaliar(id, 'DEFERIR');
  }

  // ==========================================
  // INDEFERIR SOLICITAÇÃO
  // ==========================================

  indeferir(id: number): void {

    if (this.avaliando) {
      return;
    }

    const observacao = prompt(
      'Informe o motivo do indeferimento:'
    );

    if (observacao === null) {
      return;
    }

    if (!observacao.trim()) {

      alert(
        'É necessário informar uma justificativa.'
      );

      return;
    }

    this.avaliar(
      id,
      'INDEFERIR',
      observacao.trim()
    );
  }

  // ==========================================
  // ENVIAR AVALIAÇÃO PARA A API
  // ==========================================

  private avaliar(
    id: number,
    decisao: 'DEFERIR' | 'INDEFERIR',
    observacao: string = ''
  ): void {

    this.avaliando = true;
    this.erro = '';

    this.solicitacaoService
      .avaliarProfessorApi(
        id,
        decisao,
        observacao
      )
      .subscribe({

        next: () => {

          this.avaliando = false;

          alert(
            decisao === 'DEFERIR'
              ? 'Solicitação deferida com sucesso!'
              : 'Solicitação indeferida com sucesso!'
          );

          this.carregarSolicitacoes();

          this.cdr.markForCheck();
        },

        error: (erro) => {

          console.error(erro);

          this.erro =
            erro.error?.mensagem ||
            'Não foi possível avaliar a solicitação.';

          this.avaliando = false;

          this.cdr.markForCheck();
        }
      });
  }
}
