
import {
    Component,
    ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import { DatePipe } from '@angular/common';

import {
    forkJoin,
    Observable
} from 'rxjs';

import {
    Bolsista,
    AlunoElegivel
} from '../../models/bolsista';

import {
    BolsistaService
} from '../../services/bolsista.service';

@Component({
    selector: 'app-bolsistas-nuarte',

    imports: [
        FormsModule,
        DatePipe
    ],

    templateUrl: './bolsistas-nuarte.html',

    styleUrl: './bolsistas-nuarte.css'
})
export class BolsistasNuarte {

    bolsistas: Bolsista[] = [];

    elegiveis: AlunoElegivel[] = [];

    alunoSelecionado: number | null = null;

    carregando = true;

    processando = false;

    erro = '';

    erroListagem = '';

    sucesso = '';

    constructor(
        private bolsistaService: BolsistaService,
        private cdr: ChangeDetectorRef
    ) {

        this.carregarDados();
    }

    get ativos(): Bolsista[] {

        return this.bolsistas.filter(
            bolsista => bolsista.ativo
        );
    }

    get encerrados(): Bolsista[] {

        return this.bolsistas.filter(
            bolsista => !bolsista.ativo
        );
    }

    carregarDados(): void {

        this.carregando = true;

        this.erroListagem = '';

        forkJoin({

            bolsistas:
                this.bolsistaService.listar(),

            elegiveis:
                this.bolsistaService.listarElegiveis()

        }).subscribe({

            next: (resultado) => {

                this.bolsistas = resultado.bolsistas;

                this.elegiveis = resultado.elegiveis;

                this.carregando = false;

                this.cdr.markForCheck();
            },

            error: (erro) => {

                console.error(erro);

                this.erroListagem =
                    erro.error?.mensagem ||
                    'Não foi possível carregar os bolsistas.';

                this.carregando = false;

                this.cdr.markForCheck();
            }
        });
    }

    adicionar(): void {

        if (
            this.processando ||
            this.carregando ||
            this.alunoSelecionado === null
        ) {
            return;
        }

        const aluno = this.elegiveis.find(
            aluno => aluno.id === this.alunoSelecionado
        );

        if (!aluno) {
            return;
        }

        if (
            !confirm(
                `Deseja conceder permissões de bolsista a "${aluno.nome}"?`
            )
        ) {
            return;
        }

        this.executar(

            this.bolsistaService.adicionar(
                aluno.id
            ),

            () => {
                this.alunoSelecionado = null;
            }
        );
    }

    encerrar(bolsista: Bolsista): void {

        if (
            this.processando ||
            this.carregando ||
            !bolsista.ativo
        ) {
            return;
        }

        if (
            !confirm(

                `Deseja encerrar o vínculo de "${bolsista.nome}"?\n\n` +

                'O usuário perderá as permissões administrativas do NUARTE.'
            )
        ) {
            return;
        }

        this.executar(

            this.bolsistaService.encerrar(
                bolsista.id
            )
        );
    }

    private executar(

        requisicao: Observable<any>,

        aoConcluir?: () => void

    ): void {

        this.processando = true;

        this.erro = '';

        this.sucesso = '';

        requisicao.subscribe({

            next: (resposta) => {

                this.sucesso =
                    resposta.mensagem ||
                    'Operação realizada com sucesso!';

                this.processando = false;

                aoConcluir?.();

                this.carregarDados();

                this.cdr.markForCheck();
            },

            error: (erro) => {

                console.error(erro);

                this.erro =
                    erro.error?.mensagem ||
                    'Não foi possível realizar a operação.';

                this.processando = false;

                this.cdr.markForCheck();
            }
        });
    }
}
