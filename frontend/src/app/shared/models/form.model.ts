import { FormControl } from '@angular/forms';
import { TaskState } from './task.model';

/**
 * Maps every key of T to a FormControl<T[key]>, preserving required/nullable semantics.
 */
export type TFormControlCoverter<T> = {
  [P in keyof T]: FormControl<T[P] | null>;
};



// ─── Form interfaces ─────────────────────────────────────────────────────────

export interface ILoginForm {
  email: string;
  password: string;
}

export interface IRegisterForm {
  email: string;
  password: string;
  confirmPassword: string;
}

export interface IFilterForm {
  title: string;
  status: string;
  priority: string;
}

export interface ITaskForm {
  title: string;
  description: string;
  priority: number;
  status: TaskState;
}
