import { TaskStatusPipe } from './task-status.pipe';

describe('TaskStatusPipe', () => {
  let pipe: TaskStatusPipe;

  beforeEach(() => {
    pipe = new TaskStatusPipe();
  });

  it('should return "Pendiente" for Pendiente', () => {
    expect(pipe.transform('Pendiente')).toBe('Pendiente');
  });

  it('should return "En progreso" for EnProgreso', () => {
    expect(pipe.transform('EnProgreso')).toBe('En progreso');
  });

  it('should return "Completada" for Completada', () => {
    expect(pipe.transform('Completada')).toBe('Completada');
  });

  it('should return the input value for unknown status', () => {
    const unknown = 'Desconocido' as Parameters<typeof pipe.transform>[0];
    expect(pipe.transform(unknown)).toBe('Desconocido');
  });
});