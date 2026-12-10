
import {
  Component,
  ChangeDetectorRef
} from '@angular/core';

import { DatePipe } from '@angular/common';

import { forkJoin } from 'rxjs';

import { Solicitacao } from '../../models/solicitacao';

import { Emprestimo } from '../../models/emprestimo';

import {
  SolicitacaoService
} from '../../services/solicitacao.service';

import {
  EmprestimoService
} from '../../services/emprestimo';

@Component({
  selector: 'app-emprestimos-nuarte',
  imports: [DatePipe],
  templateUrl: './emprestimos-nuarte.html',
  styleUrl: './emprestimos-nuarte.css'
})
export class EmprestimosNuarte {

  aprovadas: Solicitacao[] = [];

  emprestimosAtivos: Emprestimo[] = [];

  emprestimosFinalizados: Emprestimo[] = [];

  carregando = true;

  processando = false;

  erro = '';

  constructor(
    private solicitacaoService: SolicitacaoService,
    private emprestimoService: EmprestimoService,
    private cdr: ChangeDetectorRef
  ) {
    this.carregarDados();
  }

  // ==========================================
  // CARREGAR DADOS
  // ==========================================

  carregarDados(): void {

    this.carregando = true;
    this.erro = '';

    forkJoin({

      aprovadas:
        this.solicitacaoService.listarAprovadasApi(),

      emprestimos:
        this.emprestimoService.listarEmprestimos()

    }).subscribe({

      next: ({ aprovadas, emprestimos }) => {

        this.aprovadas = aprovadas;

        this.emprestimosAtivos = emprestimos.filter(
          emprestimo =>
            emprestimo.status === 'EMPRESTADA'
        );

        this.emprestimosFinalizados = emprestimos.filter(
          emprestimo =>
            emprestimo.status === 'FINALIZADA'
        );

        this.carregando = false;

        this.cdr.markForCheck();
      },

      error: (erro) => {

        console.error(erro);

        this.erro =
          'Não foi possível carregar os empréstimos.';

        this.carregando = false;

        this.cdr.markForCheck();
      }
    });
  }

  // ==========================================
  // REGISTRAR RETIRADA
  // ==========================================

  registrarRetirada(
    solicitacaoId: number
  ): void {

    if (this.processando || this.carregando) {
      return;
    }

    const confirmar = confirm(
      'Confirma a retirada dos itens desta solicitação?'
    );

    if (!confirmar) {
      return;
    }

    this.processando = true;
    this.erro = '';

    this.emprestimoService
      .registrarRetirada(solicitacaoId)
      .subscribe({

        next: () => {

          this.processando = false;

          alert(
            'Retirada registrada com sucesso!'
          );

          this.carregarDados();

          this.cdr.markForCheck();
        },

        error: (erro) => {

          console.error(erro);

          this.erro =
            erro.error?.mensagem ||
            'Não foi possível registrar a retirada.';

          this.processando = false;

          this.cdr.markForCheck();
        }
      });
  }

  // ==========================================
  // REGISTRAR DEVOLUÇÃO
  // ==========================================

  devolverItem(
    emprestimoId: number,
    itemId: number
  ): void {

    if (this.processando || this.carregando) {
      return;
    }

    const confirmar = confirm(
      'Confirma a devolução deste item?'
    );

    if (!confirmar) {
      return;
    }

    const observacao = prompt(
      'Observação sobre a devolução (opcional):',
      ''
    );

    if (observacao === null) {
      return;
    }

    this.processando = true;
    this.erro = '';

    this.emprestimoService
      .devolverItem(
        emprestimoId,
        itemId,
        observacao.trim()
      )
      .subscribe({

        next: (resposta) => {

          this.processando = false;

          if (resposta.finalizado) {

            alert(
              'Item devolvido! ' +
              'Todos os itens foram devolvidos ' +
              'e o empréstimo foi finalizado.'
            );

          } else {

            alert(
              'Item devolvido com sucesso!'
            );

          }

          this.carregarDados();

          this.cdr.markForCheck();
        },

        error: (erro) => {

          console.error(erro);

          this.erro =
            erro.error?.mensagem ||
            'Não foi possível registrar a devolução.';

          this.processando = false;

          this.cdr.markForCheck();
        }
      });
  }

  // ==========================================
  // CONTABILIZAR DEVOLUÇÕES
  // ==========================================

  contarDevolvidos(
    emprestimo: Emprestimo
  ): number {

    return emprestimo.itens.filter(
      item => item.devolvido
    ).length;
  }

  contarPendentes(
    emprestimo: Emprestimo
  ): number {

    return emprestimo.itens.filter(
      item => !item.devolvido
    ).length;
  }
}
