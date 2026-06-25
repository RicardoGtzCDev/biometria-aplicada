import { Component, input } from '@angular/core';

export type SpinnerSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  template: `
    <div class="spinner-container" [class]="'size-' + size()">
      <div class="spinner"></div>
      @if (message()) {
        <p class="message">{{ message() }}</p>
      }
    </div>
  `,
  styles: [`
    .spinner-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      padding: 1rem;
    }
    .spinner {
      border-radius: 50%;
      border: 3px solid rgba(0, 0, 0, 0.1);
      border-top-color: #0d6efd;
      animation: spin 0.7s linear infinite;
    }
    .size-sm .spinner  { width: 20px; height: 20px; border-width: 2px; }
    .size-md .spinner  { width: 36px; height: 36px; }
    .size-lg .spinner  { width: 52px; height: 52px; border-width: 4px; }
    .message { color: #666; font-size: 0.9rem; margin: 0; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `],
})
export class LoadingSpinnerComponent {
  /** Spinner size: small, medium (default), or large. */
  size = input<SpinnerSize>('md');
  /** Optional text displayed below the spinner. */
  message = input<string>('');
}