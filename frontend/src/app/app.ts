import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { AuthStore } from './core/stores/auth.store';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  template: `
    <nav>
      <a routerLink="/tasks">Tasks</a>
      @if (authStore.isAuthenticated()) {
        <button (click)="authStore.logout()">Logout</button>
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
  authStore = inject(AuthStore);
}
