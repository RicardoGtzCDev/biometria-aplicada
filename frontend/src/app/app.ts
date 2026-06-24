import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  template: `
    <nav>
      <a routerLink="/tasks">Tasks</a>
      @if (auth.isAuthenticated()) {
        <button (click)="auth.logout()">Logout</button>
      }
    </nav>
    <router-outlet />
  `,
  styles: [`
    nav {
      padding: 1rem;
      background: #f5f5f5;
      display: flex;
      gap: 1rem;
      align-items: center;
    }
  `],
})
export class App {
  auth = inject(AuthService);
}
