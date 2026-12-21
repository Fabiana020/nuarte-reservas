import { Component, inject } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SinoNotificacoes } from '../sino-notificacoes/sino-notificacoes';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, SinoNotificacoes],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class Navbar {
  auth = inject(AuthService);

}