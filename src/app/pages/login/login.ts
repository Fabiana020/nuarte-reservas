import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
@Component({selector:'app-login', imports:[FormsModule], templateUrl:'./login.html', styleUrl:'./login.css'})
export class Login {
 private auth = inject(AuthService); private router = inject(Router);
 matricula = ''; senha = ''; erro = signal(''); enviando = signal(false);
 entrar(): void {
   if (this.enviando() || !this.matricula.trim() || !this.senha) return;
   this.enviando.set(true); this.erro.set('');
   this.auth.login(this.matricula.trim(),this.senha).subscribe({next:()=>{this.senha='';this.enviando.set(false);void this.router.navigateByUrl('/catalogo');},error:e=>{this.enviando.set(false);this.erro.set(e.error?.mensagem || 'Não foi possível entrar.');}});
 }
}
