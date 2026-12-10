import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SinoNotificacoes } from '../sino-notificacoes/sino-notificacoes';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, SinoNotificacoes],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class Navbar {

}