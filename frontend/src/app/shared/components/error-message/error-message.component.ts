import { Component, input } from '@angular/core';

@Component({
  selector: 'app-error-message',
  standalone: true,
  template: `
    @if (message()) {
      <div class="error-alert" role="alert">
        <span class="icon">⚠</span>
        <span>{{ message() }}</span>
      </div>
    }
  `,
  styles: [`
    .error-alert {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1rem;
      background: #f8d7da;
      border: 1px solid #f5c2c7;
      border-radius: 4px;
      color: #842029;
      font-size: 0.9rem;
    }
    .icon { font-size: 1.1rem; flex-shrink: 0; }
  `],
})
export class ErrorMessageComponent {
  /** Error message to display. Hidden when empty or falsy. */
  message = input<string>('');
}