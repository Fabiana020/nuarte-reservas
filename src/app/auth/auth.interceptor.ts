import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { API_URL } from '../config/api.config';
export const authInterceptor: HttpInterceptorFn = (req, next) => {
 if (!req.url.startsWith(API_URL + '/') || req.url === `${API_URL}/auth/login`) return next(req);
 const auth = inject(AuthService);
 const token = auth.token;
 return next(token ? req.clone({setHeaders:{Authorization:`Bearer ${token}`}}) : req).pipe(catchError(erro => {
   if (erro.status === 401 && token && auth.token === token) auth.sair();
   return throwError(() => erro);
 }));
};
