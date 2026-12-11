import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
@Component({selector:'app-perfil',imports:[FormsModule],templateUrl:'./perfil.html',styleUrl:'./perfil.css'})
export class Perfil {
 auth = inject(AuthService); usuario = this.auth.usuario;
 receberEmail = this.usuario()?.receberEmail ?? true;
 receberSms = this.usuario()?.receberSms ?? false;
 telefone = this.usuario()?.telefone ?? '';
 salvando = signal(false); erro = signal(''); sucesso = signal('');
 salvar(): void {
  if (this.salvando()) return;
  this.erro.set(''); this.sucesso.set('');
  if (this.receberSms && !this.telefone.trim()) { this.erro.set('Informe um telefone para receber SMS.'); return; }
  this.salvando.set(true);
  this.auth.atualizarPreferencias({receberEmail:this.receberEmail,receberSms:this.receberSms,telefone:this.telefone.trim() || null}).subscribe({next:()=>{this.salvando.set(false);this.sucesso.set('Preferências salvas.');},error:e=>{this.salvando.set(false);this.erro.set(e.error?.mensagem || 'Não foi possível salvar.');}});
 }
}
