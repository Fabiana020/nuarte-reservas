
import {
    Component,
    ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { Item } from '../../models/item';
import { Professor } from '../../models/professor';

import {
    SolicitacaoService
} from '../../services/solicitacao.service';

import {
    ProfessorService
} from '../../services/professor.service';

@Component({
    selector: 'app-nova-solicitacao',
    imports: [FormsModule, RouterLink],
    templateUrl: './nova-solicitacao.html',
    styleUrl: './nova-solicitacao.css'
})
export class NovaSolicitacao {

    itens: Item[] = [];

    professores: Professor[] = [];

    finalidade = '';

    professorSelecionado: number | null = null;

    carregandoProfessores = true;

    enviando = false;

    erro = '';

    erroProfessores = '';

    constructor(
        private solicitacaoService: SolicitacaoService,
        private professorService: ProfessorService,
        private router: Router,
        private cdr: ChangeDetectorRef
    ) {

        this.carregarItens();

        this.carregarProfessores();
    }

    carregarItens(): void {

        this.itens =
            this.solicitacaoService.listarItens();
    }

    carregarProfessores(): void {

        this.carregandoProfessores = true;

        this.erroProfessores = '';

        this.professorService.listar().subscribe({

            next: (professores) => {

                this.professores = professores;

                this.carregandoProfessores = false;

                this.cdr.markForCheck();
            },

            error: (erro) => {

                console.error(erro);

                this.erroProfessores =
                    'Não foi possível carregar os professores.';

                this.carregandoProfessores = false;

                this.cdr.markForCheck();
            }
        });
    }

    removerItem(id: number): void {

        if (this.enviando) {
            return;
        }

        this.solicitacaoService.removerItem(id);

        this.carregarItens();
    }

    enviarSolicitacao(): void {

        if (this.enviando) {
            return;
        }

        this.erro = '';

        if (this.itens.length === 0) {

            this.erro =
                'Selecione pelo menos um item.';

            return;
        }

        if (!this.finalidade.trim()) {

            this.erro =
                'Informe a finalidade da solicitação.';

            return;
        }

        if (!this.professorSelecionado) {

            this.erro =
                'Selecione o professor responsável.';

            return;
        }

        this.enviando = true;

        this.solicitacaoService.criarSolicitacaoApi(
            this.finalidade.trim(),
            this.professorSelecionado
        ).subscribe({

            next: () => {

                this.carregarItens();

                this.finalidade = '';

                this.professorSelecionado = null;

                this.enviando = false;

                this.cdr.markForCheck();

                alert(
                    'Solicitação enviada com sucesso!'
                );

                this.router.navigate([
                    '/minhas-solicitacoes'
                ]);
            },

            error: (erro) => {

                console.error(erro);

                this.erro =
                    erro.error?.mensagem ||
                    'Não foi possível enviar a solicitação.';

                this.enviando = false;

                this.cdr.markForCheck();
            }
        });
    }
}
