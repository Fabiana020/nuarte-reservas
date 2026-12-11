import { Component, inject } from '@angular/core';
import { AuthService } from './services/auth.service';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './components/navbar/navbar';

@Component({
  selector: 'app-root',

  imports: [
    RouterOutlet,
    Navbar
  ],

  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App { constructor() { inject(AuthService).restaurar().subscribe(); } }