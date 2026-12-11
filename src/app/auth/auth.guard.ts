import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { Papel } from '../models/usuario';
export const authGuard: CanActivateFn = (route, state) => {
 const auth = inject(AuthService), router = inject(Router);
 return auth.restaurar().pipe(map(u => {
   if (!u) return router.createUrlTree(['/login']);
   const papeis = route.data['papeis'] as Papel[] | undefined;
   return !papeis || papeis.some(p => u.papeis.includes(p)) ? true : router.createUrlTree(['/catalogo']);
 }));
};
