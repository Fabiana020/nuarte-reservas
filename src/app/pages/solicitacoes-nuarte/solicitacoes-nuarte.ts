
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
  selector: 'app-solicitacoes-nuarte',
  imports: [DatePipe],
  templateUrl: './solicitacoes-nuarte.html',
  styleUrl: './solicitacoes-nuarte.css'
})
export class SolicitacoesNuarte {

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
      .listarNuarteApi()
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
  // APROVAR SOLICITAÇÃO
  // ==========================================

  aprovar(id: number): void {

    if (this.avaliando) {
      return;
    }

    const confirmar = confirm(
      'Deseja aprovar esta solicitação? ' +
      'Os itens serão reservados automaticamente.'
    );

    if (!confirmar) {
      return;
    }

    this.avaliar(id, 'APROVAR');
  }

  // ==========================================
  // NEGAR SOLICITAÇÃO
  // ==========================================

  negar(id: number): void {

    if (this.avaliando) {
      return;
    }

    const observacao = prompt(
      'Informe o motivo da negativa:'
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
      'NEGAR',
      observacao.trim()
    );
  }

  // ==========================================
  // ENVIAR AVALIAÇÃO PARA A API
  // ==========================================

  private avaliar(
    id: number,
    decisao: 'APROVAR' | 'NEGAR',
    observacao: string = ''
  ): void {

    this.avaliando = true;
    this.erro = '';

    this.solicitacaoService
      .avaliarNuarteApi(
        id,
        decisao,
        observacao
      )
      .subscribe({

        next: () => {

          this.avaliando = false;

          alert(
            decisao === 'APROVAR'
              ? 'Solicitação aprovada com sucesso!'
              : 'Solicitação negada com sucesso!'
          );

          this.carregarSolicitacoes();

          this.cdr.markForCheck();
        },

        error: (erro) => {

          console.error(erro);

          this.erro =
            erro.error?.mensagem ||
            'Não foi possível avaliar a solicitação.';

          const itensIndisponiveis =
            erro.error?.itensIndisponiveis;

          if (
            Array.isArray(itensIndisponiveis) &&
            itensIndisponiveis.length > 0
          ) {

            const nomes = itensIndisponiveis
              .map(item => item.nome)
              .join(', ');

            this.erro +=
              ` Itens indisponíveis: ${nomes}.`;
          }

          this.avaliando = false;

          this.cdr.markForCheck();
        }
      });
  }
}
