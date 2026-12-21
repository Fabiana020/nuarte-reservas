import { AuthService } from '../../services/auth.service';
import { Component, ChangeDetectorRef, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SolicitacaoService } from '../../services/solicitacao.service';

import { Item } from '../../models/item';
import { ItemService } from '../../services/item.service';
import {GaleriaItem} from '../../components/galeria-item/galeria-item';
import {InteresseService} from '../../services/interesse.service';

@Component({
  selector: 'app-detalhes-item',
  imports: [RouterLink, GaleriaItem],
  templateUrl: './detalhes-item.html',
  styleUrl: './detalhes-item.css'
})
export class DetalhesItem {
  auth = inject(AuthService);

  item?: Item;
  carregando = true;
  erro = '';

  constructor(
    private route: ActivatedRoute,
    private itemService: ItemService,
    private solicitacaoService: SolicitacaoService,
    private interesseService: InteresseService,
    
    private cdr: ChangeDetectorRef
  ) {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.itemService.buscarPorIdApi(id).subscribe({
      next: (item) => {
        this.item = item;
        this.carregando = false;
        
        this.cdr.markForCheck();
      },

      error: (erro) => {
        console.error('Erro ao buscar item:', erro);

        this.erro = erro.status === 404
          ? 'Item não encontrado.'
          : 'Não foi possível carregar o item.';

        this.carregando = false;
        
        this.cdr.markForCheck();
      }
    });
  }

  get itemAdicionado(): boolean {
    const id = this.item?.id;
    return id !== undefined &&
      this.solicitacaoService.listarItens().some(item => item.id === id);
  }

  adicionarSolicitacao(): void {
  if (this.auth.temPapel('ALUNO') && this.item && this.item.status === 'DISPONIVEL') {
    this.solicitacaoService.adicionarItem(this.item);
  }
}


interesseProcessando = false;

mensagemInteresse = '';

erroInteresse = '';

registrarInteresse(): void {

    if (
        !this.auth.temPapel('ALUNO') || !this.item ||
        this.interesseProcessando
    ) {
        return;
    }

    this.interesseProcessando = true;

    this.mensagemInteresse = '';

    this.erroInteresse = '';

    this.interesseService
        .adicionar(this.item.id)
        .subscribe({

            next: (resposta) => {

                this.mensagemInteresse =
                    resposta.mensagem ||
                    'Interesse registrado com sucesso!';

                this.interesseProcessando = false;

                this.cdr.markForCheck();
            },

            error: (erro) => {

                console.error(erro);

                this.erroInteresse =
                    erro.error?.mensagem ||
                    'Não foi possível registrar o interesse.';

                this.interesseProcessando = false;

                this.cdr.markForCheck();
            }
        });
}

}