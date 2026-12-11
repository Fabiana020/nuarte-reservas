import { authGuard } from './auth/auth.guard';
import { Routes } from '@angular/router';

import { Login } from './pages/login/login';
import { Catalogo } from './pages/catalogo/catalogo';
import { DetalhesItem } from './pages/detalhes-item/detalhes-item';
import { MinhasSolicitacoes } from './pages/minhas-solicitacoes/minhas-solicitacoes';
import { Perfil } from './pages/perfil/perfil';
import { NovaSolicitacao } from './pages/nova-solicitacao/nova-solicitacao';
import { SolicitacoesProfessor } from './pages/solicitacoes-professor/solicitacoes-professor';
import { SolicitacoesNuarte } from './pages/solicitacoes-nuarte/solicitacoes-nuarte';
import { EmprestimosNuarte } from './pages/emprestimos-nuarte/emprestimos-nuarte';
import { CategoriasNuarte } from './pages/categorias-nuarte/categorias-nuarte';
import { ItensNuarte } from './pages/itens-nuarte/itens-nuarte';
import { BolsistasNuarte } from './pages/bolsistas-nuarte/bolsistas-nuarte';
import { MeusInteresses } from './pages/meus-interesses/meus-interesses';
import { Notificacoes } from './pages/notificacoes/notificacoes';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'catalogo',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: Login
  },
  {
    path: 'catalogo',
    component: Catalogo
  },
  {
    path: 'item/:id',
    component: DetalhesItem
  },
  {
    path: 'solicitacao/nova',
    component: NovaSolicitacao,
    canActivate: [authGuard],
    data: { papeis: ['ALUNO'] }
  },
  {
    path: 'minhas-solicitacoes',
    component: MinhasSolicitacoes,
    canActivate: [authGuard],
    data: { papeis: ['ALUNO'] }
  },
  {
    path: 'perfil',
    component: Perfil,
    canActivate: [authGuard]
  },
  {
    path: 'professor/solicitacoes',
    component: SolicitacoesProfessor,
    canActivate: [authGuard],
    data: { papeis: ['PROFESSOR'] }
  },
  {
    path: 'nuarte/solicitacoes',
    component: SolicitacoesNuarte,
    canActivate: [authGuard],
    data: { papeis: ['BOLSISTA', 'RESPONSAVEL'] }
  },
  {
    path: 'nuarte/emprestimos',
    component: EmprestimosNuarte,
    canActivate: [authGuard],
    data: { papeis: ['BOLSISTA', 'RESPONSAVEL'] }
  },
    {
    path: 'nuarte/categorias',
    component: CategoriasNuarte,
    canActivate: [authGuard],
    data: { papeis: ['BOLSISTA', 'RESPONSAVEL'] }
  },
  {
    path: 'nuarte/itens',
    component: ItensNuarte,
    canActivate: [authGuard],
    data: { papeis: ['BOLSISTA', 'RESPONSAVEL'] }
  },
  {
    path: 'nuarte/bolsistas',
    component: BolsistasNuarte,
    canActivate: [authGuard],
    data: { papeis: ['RESPONSAVEL'] }
  },
  {
    path: 'meus-interesses',
    component: MeusInteresses,
    canActivate: [authGuard],
    data: { papeis: ['ALUNO'] }
  },
  {
    path: 'notificacoes',
    component: Notificacoes,
    canActivate: [authGuard]
  },
  {
    path: '**',
    redirectTo: 'catalogo'
  },
];