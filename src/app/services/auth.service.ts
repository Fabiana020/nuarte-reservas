import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, of, tap, map, catchError, finalize, shareReplay, Subject } from 'rxjs';
import { API_URL } from '../config/api.config';
import { Usuario, Papel } from '../models/usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
 private http = inject(HttpClient);
 private router = inject(Router);
 private chave = 'nuarte.token';
 private estado = signal<Usuario | null>(null);
 readonly usuario = this.estado.asReadonly();
 readonly sessaoAlterada = new Subject<void>();
 private consulta?: Observable<Usuario | null>;
 private timer?: ReturnType<typeof setTimeout>;
 get token(): string | null { return sessionStorage.getItem(this.chave); }
 temPapel(...papeis: Papel[]): boolean { return papeis.some(p => this.usuario()?.papeis.includes(p)); }
 private programarExpiracao(token: string): void {
   clearTimeout(this.timer);
   try {
     const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
     const ms = payload.exp * 1000 - Date.now();
     if (!Number.isFinite(ms) || ms <= 0) { this.sair(); return; }
     this.timer = setTimeout(() => { if (this.token === token) this.sair(); }, Math.min(ms, 2147483647));
   } catch { this.sair(); }
 }
 login(matricula: string, senha: string) {
   return this.http.post<{token: string; usuario: Usuario}>(`${API_URL}/auth/login`, {matricula, senha}).pipe(tap(r => {
     this.sessaoAlterada.next();
     sessionStorage.setItem(this.chave, r.token);
     this.estado.set(r.usuario);
     this.programarExpiracao(r.token);
   }));
 }
 restaurar(): Observable<Usuario | null> {
   const token = this.token;
   if (!token) return of(null);
   if (this.consulta) return this.consulta;
   this.consulta = this.http.get<Usuario>(`${API_URL}/auth/me`).pipe(
     map(u => { if (this.token !== token) return null; this.estado.set(u); this.programarExpiracao(token); return this.usuario(); }),
     catchError(() => of(null)), finalize(() => { this.consulta = undefined; }), shareReplay({bufferSize:1,refCount:false})
   );
   return this.consulta;
 }
 atualizarPreferencias(dados: Pick<Usuario,'receberEmail'|'receberSms'|'telefone'>) {
   const token = this.token;
   return this.http.patch<Pick<Usuario,'receberEmail'|'receberSms'|'telefone'>>(`${API_URL}/usuarios/me/preferencias`, dados).pipe(tap(r => {
     const u = this.usuario();
     if (u && token === this.token) this.estado.set({...u, receberEmail:r.receberEmail, receberSms:r.receberSms, telefone:r.telefone});
   }));
 }
 sair(): void {
   clearTimeout(this.timer);
   sessionStorage.removeItem(this.chave);
   this.estado.set(null);
   this.sessaoAlterada.next();
   void this.router.navigateByUrl('/login');
 }
}
