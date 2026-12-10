
import {
    Component,
    ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import {
    Categoria
} from '../../models/categoria';

import {
    CategoriaService
} from '../../services/categoria.service';

@Component({

    selector: 'app-categorias-nuarte',

    imports: [
        FormsModule
    ],

    templateUrl: './categorias-nuarte.html',

    styleUrl: './categorias-nuarte.css'
})
export class CategoriasNuarte {

    categorias: Categoria[] = [];

    nome = '';

    descricao = '';

    categoriaEditando: number | null = null;

    carregando = true;

    processando = false;

    erro = '';

    erroListagem = '';

    sucesso = '';

    constructor(

        private categoriaService: CategoriaService,

        private cdr: ChangeDetectorRef

    ) {

        this.carregarCategorias();
    }

    // ======================================
    // CARREGAR CATEGORIAS
    // ======================================

    carregarCategorias(): void {

        this.carregando = true;

        this.erroListagem = '';

        this.categoriaService
            .listarGerenciamento()
            .subscribe({

                next: (categorias) => {

                    this.categorias = categorias;

                    this.carregando = false;

                    this.cdr.markForCheck();
                },

                error: (erro) => {

                    console.error(erro);

                    this.erroListagem =
                        erro.error?.mensagem ||
                        'Não foi possível carregar as categorias.';

                    this.carregando = false;

                    this.cdr.markForCheck();
                }
            });
    }

    // ======================================
    // CADASTRAR OU EDITAR
    // ======================================

    salvar(): void {

        if (this.processando) {
            return;
        }

        this.erro = '';

        this.sucesso = '';

        if (!this.nome.trim()) {

            this.erro =
                'Informe o nome da categoria.';

            return;
        }

        this.processando = true;

        const requisicao =
            this.categoriaEditando === null

                ? this.categoriaService.criar(
                    this.nome.trim(),
                    this.descricao.trim()
                )

                : this.categoriaService.editar(
                    this.categoriaEditando,
                    this.nome.trim(),
                    this.descricao.trim()
                );

        requisicao.subscribe({

            next: (resposta) => {

                this.sucesso =
                    resposta.mensagem ||
                    'Categoria salva com sucesso!';

                this.processando = false;

                this.limparFormulario();

                this.carregarCategorias();

                this.cdr.markForCheck();
            },

            error: (erro) => {

                console.error(erro);

                this.erro =
                    erro.error?.mensagem ||
                    'Não foi possível salvar a categoria.';

                this.processando = false;

                this.cdr.markForCheck();
            }
        });
    }

    // ======================================
    // INICIAR EDIÇÃO
    // ======================================

    iniciarEdicao(categoria: Categoria): void {

        if (this.processando) {
            return;
        }

        this.categoriaEditando = categoria.id;

        this.nome = categoria.nome;

        this.descricao =
            categoria.descricao || '';

        this.erro = '';

        this.sucesso = '';

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    // ======================================
    // LIMPAR FORMULÁRIO
    // ======================================

    limparFormulario(): void {

        this.categoriaEditando = null;

        this.nome = '';

        this.descricao = '';
    }

    cancelarEdicao(): void {

        if (this.processando) {
            return;
        }

        this.limparFormulario();

        this.erro = '';

        this.sucesso = '';
    }

    // ======================================
    // ATIVAR OU DESATIVAR
    // ======================================

    alterarSituacao(categoria: Categoria): void {

        if (this.processando) {
            return;
        }

        const novoEstado = !categoria.ativo;

        const acao = novoEstado
            ? 'reativar'
            : 'desativar';

        const confirmado = confirm(
            `Deseja ${acao} a categoria "${categoria.nome}"?`
        );

        if (!confirmado) {
            return;
        }

        this.processando = true;

        this.erro = '';

        this.sucesso = '';

        this.categoriaService
            .alterarSituacao(
                categoria.id,
                novoEstado
            )
            .subscribe({

                next: (resposta) => {

                    this.sucesso =
                        resposta.mensagem ||
                        'Categoria atualizada!';

                    this.processando = false;

                    this.carregarCategorias();

                    this.cdr.markForCheck();
                },

                error: (erro) => {

                    console.error(erro);

                    this.erro =
                        erro.error?.mensagem ||
                        'Não foi possível alterar a categoria.';

                    this.processando = false;

                    this.cdr.markForCheck();
                }
            });
    }
}
