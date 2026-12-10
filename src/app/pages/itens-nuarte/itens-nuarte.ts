
import {
    Component,
    ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import { RouterLink } from '@angular/router';

import {
    Observable,
    forkJoin
} from 'rxjs';

import {
    ItemGerenciamento,
    DadosItem
} from '../../models/item-gerenciamento';

import { Categoria } from '../../models/categoria';

import { FotoItem } from '../../models/foto-item';

import {
    GerenciamentoItemService
} from '../../services/gerenciamento-item.service';

import {
    CategoriaService
} from '../../services/categoria.service';

import {
    FotoItemService
} from '../../services/foto-item.service';

@Component({

    selector: 'app-itens-nuarte',

    imports: [
        FormsModule,
        RouterLink
    ],

    templateUrl: './itens-nuarte.html',

    styleUrl: './itens-nuarte.css'
})
export class ItensNuarte {

    // ======================================
    // DADOS
    // ======================================

    itens: ItemGerenciamento[] = [];

    categorias: Categoria[] = [];

    fotos: FotoItem[] = [];

    // ======================================
    // FORMULÁRIO
    // ======================================

    nome = '';

    descricao = '';

    categoriaId: number | null = null;

    itemEditando: number | null = null;

    // ======================================
    // FILTROS
    // ======================================

    pesquisa = '';

    filtroCategoria: number | null = null;

    filtroStatus = '';

    filtroSituacao = '';

    // ======================================
    // FOTOGRAFIAS
    // ======================================

    itemFotos: ItemGerenciamento | null = null;

    arquivoSelecionado: File | null = null;

    carregandoFotos = false;

    erroFotos = '';

    sucessoFotos = '';

    // ======================================
    // CONTROLE DA INTERFACE
    // ======================================

    carregando = true;

    processando = false;

    erro = '';

    erroListagem = '';

    sucesso = '';

    constructor(

        private gerenciamentoService:
            GerenciamentoItemService,

        private categoriaService:
            CategoriaService,

        private fotoService:
            FotoItemService,

        private cdr: ChangeDetectorRef

    ) {

        this.carregarDados();
    }

    // ======================================
    // CARREGAR DADOS
    // ======================================

    carregarDados(): void {

        this.carregando = true;

        this.erroListagem = '';

        forkJoin({

            itens:
                this.gerenciamentoService.listar(),

            categorias:
                this.categoriaService
                    .listarGerenciamento()

        }).subscribe({

            next: (resultado) => {

                this.itens = resultado.itens;

                this.categorias =
                    resultado.categorias;

                this.carregando = false;

                this.cdr.markForCheck();
            },

            error: (erro) => {

                console.error(erro);

                this.erroListagem =
                    erro.error?.mensagem ||
                    'Não foi possível carregar o acervo.';

                this.carregando = false;

                this.cdr.markForCheck();
            }
        });
    }

    // ======================================
    // CATEGORIAS ATIVAS
    // ======================================

    get categoriasAtivas(): Categoria[] {

        return this.categorias.filter(
            categoria => categoria.ativo
        );
    }

    // ======================================
    // FILTRAR ITENS
    // ======================================

    get itensFiltrados(): ItemGerenciamento[] {

        const termo =
            this.pesquisa.trim().toLowerCase();

        return this.itens.filter(item => {

            const correspondePesquisa =

                !termo ||

                item.nome
                    .toLowerCase()
                    .includes(termo) ||

                item.descricao
                    .toLowerCase()
                    .includes(termo);

            const correspondeCategoria =

                this.filtroCategoria === null ||

                item.categoriaId ===
                    this.filtroCategoria;

            const correspondeStatus =

                !this.filtroStatus ||

                item.status === this.filtroStatus;

            const correspondeSituacao =

                !this.filtroSituacao ||

                (
                    this.filtroSituacao === 'ATIVO' &&
                    item.ativo
                ) ||

                (
                    this.filtroSituacao === 'INATIVO' &&
                    !item.ativo
                );

            return (

                correspondePesquisa &&

                correspondeCategoria &&

                correspondeStatus &&

                correspondeSituacao
            );
        });
    }

    limparFiltros(): void {

        this.pesquisa = '';

        this.filtroCategoria = null;

        this.filtroStatus = '';

        this.filtroSituacao = '';
    }

    // ======================================
    // INDICADORES
    // ======================================

    get totalAtivos(): number {

        return this.itens.filter(
            item => item.ativo
        ).length;
    }

    get totalDisponiveis(): number {

        return this.itens.filter(
            item =>
                item.ativo &&
                item.status === 'DISPONIVEL'
        ).length;
    }

    get totalManutencao(): number {

        return this.itens.filter(
            item =>
                item.ativo &&
                item.status === 'MANUTENCAO'
        ).length;
    }

    // ======================================
    // CADASTRAR OU EDITAR ITEM
    // ======================================

    salvar(): void {

        if (this.processando) {
            return;
        }

        this.erro = '';

        this.sucesso = '';

        if (!this.nome.trim()) {

            this.erro =
                'Informe o nome do item.';

            return;
        }

        if (!this.descricao.trim()) {

            this.erro =
                'Informe a descrição do item.';

            return;
        }

        if (this.categoriaId === null) {

            this.erro =
                'Selecione uma categoria.';

            return;
        }

        const dados: DadosItem = {

            nome: this.nome.trim(),

            descricao: this.descricao.trim(),

            categoriaId: this.categoriaId
        };

        const requisicao =

            this.itemEditando === null

                ? this.gerenciamentoService
                    .criar(dados)

                : this.gerenciamentoService
                    .editar(
                        this.itemEditando,
                        dados
                    );

        this.executarOperacao(
            requisicao,
            () => this.limparFormulario()
        );
    }

    // ======================================
    // INICIAR EDIÇÃO
    // ======================================

    iniciarEdicao(
        item: ItemGerenciamento
    ): void {

        if (this.processando) {
            return;
        }

        this.itemEditando = item.id;

        this.nome = item.nome;

        this.descricao = item.descricao;

        this.categoriaId = item.categoriaId;

        this.erro = '';

        this.sucesso = '';

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    limparFormulario(): void {

        this.itemEditando = null;

        this.nome = '';

        this.descricao = '';

        this.categoriaId = null;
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
    // VERIFICAR SE ITEM ESTÁ EM USO
    // ======================================

    itemEmUso(item: ItemGerenciamento): boolean {

        return (

            item.status === 'RESERVADO' ||

            item.status === 'EMPRESTADO'
        );
    }

    // ======================================
    // MANUTENÇÃO
    // ======================================

    alterarManutencao(
        item: ItemGerenciamento
    ): void {

        if (
            this.processando ||
            this.itemEmUso(item) ||
            !item.ativo
        ) {
            return;
        }

        const novoStatus =

            item.status === 'MANUTENCAO'

                ? 'DISPONIVEL'

                : 'MANUTENCAO';

        const acao =

            novoStatus === 'MANUTENCAO'

                ? 'colocar em manutenção'

                : 'retirar da manutenção';

        if (
            !confirm(
                `Deseja ${acao} o item "${item.nome}"?`
            )
        ) {
            return;
        }

        this.executarOperacao(

            this.gerenciamentoService
                .alterarStatus(
                    item.id,
                    novoStatus
                )
        );
    }

    // ======================================
    // ATIVAR OU DESATIVAR
    // ======================================

    alterarSituacao(
        item: ItemGerenciamento
    ): void {

        if (
            this.processando ||
            this.itemEmUso(item)
        ) {
            return;
        }

        const novoEstado = !item.ativo;

        const acao = novoEstado

            ? 'reativar'

            : 'desativar';

        if (
            !confirm(
                `Deseja ${acao} o item "${item.nome}"?`
            )
        ) {
            return;
        }

        this.executarOperacao(

            this.gerenciamentoService
                .alterarSituacao(
                    item.id,
                    novoEstado
                )
        );
    }

    // ======================================
    // EXCLUIR ITEM
    // ======================================

    excluirItem(
        item: ItemGerenciamento
    ): void {

        if (
            this.processando ||
            this.itemEmUso(item)
        ) {
            return;
        }

        const confirmado = confirm(

            `Deseja excluir permanentemente "${item.nome}"?\n\n` +

            'Esta ação não poderá ser desfeita.'
        );

        if (!confirmado) {
            return;
        }

        this.executarOperacao(

            this.gerenciamentoService
                .excluir(item.id),

            () => {

                if (this.itemEditando === item.id) {

                    this.limparFormulario();
                }

                if (this.itemFotos?.id === item.id) {

                    this.fecharFotos();
                }
            }
        );
    }

    // ======================================
    // EXECUTAR OPERAÇÕES DOS ITENS
    // ======================================

    private executarOperacao(

        requisicao: Observable<any>,

        aoConcluir?: () => void

    ): void {

        this.processando = true;

        this.erro = '';

        this.sucesso = '';

        requisicao.subscribe({

            next: (resposta) => {

                this.processando = false;

                this.sucesso =
                    resposta.mensagem ||
                    'Operação realizada com sucesso!';

                aoConcluir?.();

                this.carregarDados();

                this.cdr.markForCheck();
            },

            error: (erro) => {

                console.error(erro);

                this.processando = false;

                this.erro =
                    erro.error?.mensagem ||
                    'Não foi possível realizar a operação.';

                this.cdr.markForCheck();
            }
        });
    }

    // ======================================
    // ABRIR GERENCIAMENTO DE FOTOGRAFIAS
    // ======================================

    abrirFotos(
        item: ItemGerenciamento
    ): void {

        if (
            this.processando ||
            this.carregandoFotos
        ) {
            return;
        }

        this.itemFotos = item;

        this.fotos = [];

        this.arquivoSelecionado = null;

        this.erroFotos = '';

        this.sucessoFotos = '';

        this.carregarFotos();
    }

    fecharFotos(): void {

        if (
            this.processando ||
            this.carregandoFotos
        ) {
            return;
        }

        this.itemFotos = null;

        this.fotos = [];

        this.arquivoSelecionado = null;

        this.erroFotos = '';

        this.sucessoFotos = '';
    }

    // ======================================
    // LISTAR FOTOGRAFIAS
    // ======================================

    carregarFotos(): void {

        if (!this.itemFotos) {
            return;
        }

        this.carregandoFotos = true;

        this.erroFotos = '';

        this.fotoService

            .listarGerenciamento(
                this.itemFotos.id
            )

            .subscribe({

                next: (fotos) => {

                    this.fotos = fotos;

                    this.carregandoFotos = false;

                    this.cdr.markForCheck();
                },

                error: (erro) => {

                    console.error(erro);

                    this.erroFotos =
                        erro.error?.mensagem ||
                        'Não foi possível carregar as fotografias.';

                    this.carregandoFotos = false;

                    this.cdr.markForCheck();
                }
            });
    }

    // ======================================
    // SELECIONAR ARQUIVO
    // ======================================

    selecionarArquivo(evento: Event): void {

        const input =
            evento.target as HTMLInputElement;

        const arquivo = input.files?.[0];

        this.arquivoSelecionado = null;

        this.erroFotos = '';

        this.sucessoFotos = '';

        if (!arquivo) {
            return;
        }

        const tiposPermitidos = [

            'image/jpeg',

            'image/png',

            'image/webp'
        ];

        if (
            !tiposPermitidos.includes(arquivo.type)
        ) {

            this.erroFotos =
                'Selecione uma imagem JPG, PNG ou WebP.';

            input.value = '';

            return;
        }

        if (arquivo.size > 5 * 1024 * 1024) {

            this.erroFotos =
                'A fotografia deve ter até 5 MB.';

            input.value = '';

            return;
        }

        this.arquivoSelecionado = arquivo;
    }

    // ======================================
    // ENVIAR FOTOGRAFIA
    // ======================================

    enviarFoto(
        input: HTMLInputElement
    ): void {

        if (
            this.processando ||
            !this.itemFotos ||
            !this.arquivoSelecionado
        ) {
            return;
        }

        this.executarOperacaoFoto(

            this.fotoService.adicionar(

                this.itemFotos.id,

                this.arquivoSelecionado
            ),

            () => {

                this.arquivoSelecionado = null;

                input.value = '';
            }
        );
    }

    // ======================================
    // DEFINIR FOTOGRAFIA PRINCIPAL
    // ======================================

    definirPrincipal(foto: FotoItem): void {

        if (
            this.processando ||
            !this.itemFotos ||
            foto.principal
        ) {
            return;
        }

        this.executarOperacaoFoto(

            this.fotoService.definirPrincipal(

                this.itemFotos.id,

                foto.id
            )
        );
    }

    // ======================================
    // EXCLUIR FOTOGRAFIA
    // ======================================

    excluirFoto(foto: FotoItem): void {

        if (
            this.processando ||
            !this.itemFotos
        ) {
            return;
        }

        if (
            !confirm(
                'Deseja excluir esta fotografia?'
            )
        ) {
            return;
        }

        this.executarOperacaoFoto(

            this.fotoService.excluir(

                this.itemFotos.id,

                foto.id
            )
        );
    }

    // ======================================
    // EXECUTAR OPERAÇÕES DAS FOTOGRAFIAS
    // ======================================

    private executarOperacaoFoto(

        requisicao: Observable<any>,

        aoConcluir?: () => void

    ): void {

        this.processando = true;

        this.erroFotos = '';

        this.sucessoFotos = '';

        requisicao.subscribe({

            next: (resposta) => {

                this.processando = false;

                this.sucessoFotos =
                    resposta.mensagem ||
                    'Operação realizada com sucesso!';

                aoConcluir?.();

                this.carregarFotos();

                this.carregarDados();

                this.cdr.markForCheck();
            },

            error: (erro) => {

                console.error(erro);

                this.processando = false;

                this.erroFotos =
                    erro.error?.mensagem ||
                    'Não foi possível gerenciar a fotografia.';

                this.cdr.markForCheck();
            }
        });
    }

    // ======================================
    // FORMATAR STATUS
    // ======================================

    formatarStatus(status: string): string {

        switch (status) {

            case 'DISPONIVEL':
                return 'Disponível';

            case 'RESERVADO':
                return 'Reservado';

            case 'EMPRESTADO':
                return 'Emprestado';

            case 'MANUTENCAO':
                return 'Em manutenção';

            default:
                return status;
        }
    }
}
