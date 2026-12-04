import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { Routine, RoutineChanges, Stretch } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';
import { ADDED_CONFIRMATION_MS, AddToRoutineSheet } from './add-to-routine-sheet';

const POMBO: Stretch = {
  code: 'pombo',
  area: 'GLUTEOS',
  name: 'Pombo',
  description: 'x',
  measure: 'time',
  sides: 'each',
  target: 30,
  customized: false,
  customPhoto: false,
  imageUrl: null,
};

const BORBOLETA: Stretch = { ...POMBO, code: 'borboleta', name: 'Borboleta', sides: 'both' };

const NOITE: Routine = {
  id: 'noite',
  name: 'Antes de dormir',
  icon: null,
  coverUrl: null,
  seconds: 30,
  steps: [{ stretch: BORBOLETA, measure: 'reps', sides: 'both', target: 8, customTarget: true }],
};

const MANHA: Routine = {
  id: 'manha',
  name: 'Manhã',
  icon: null,
  coverUrl: null,
  seconds: 60,
  steps: [{ stretch: POMBO, measure: 'time', sides: 'each', target: 30, customTarget: false }],
};

describe('AddToRoutineSheet', () => {
  let restoreDialogs: () => void;
  let updateRoutine: ReturnType<typeof vi.fn>;
  let createRoutine: ReturnType<typeof vi.fn>;
  let routinesSaved: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    restoreDialogs = stubDialogs();
    updateRoutine = vi.fn((id: string) => of({ ...NOITE, id }));
    createRoutine = vi.fn(() => of({ ...NOITE, id: 'nova' }));
    routinesSaved = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: StretchingApi, useValue: { updateRoutine, createRoutine } },
        { provide: StretchingStore, useValue: { routines: signal([NOITE, MANHA]), routinesSaved } },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreDialogs();
  });

  async function render() {
    const fixture = TestBed.createComponent(AddToRoutineSheet);
    fixture.componentInstance.open(POMBO);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const row = (name: string) =>
      [...element.querySelectorAll<HTMLButtonElement>('.menu-item')].find((item) =>
        item.textContent?.includes(name),
      );
    const dialog = () => element.querySelector('dialog');
    return { fixture, element, row, dialog };
  }

  it('should list the routines and block the ones that already have the stretch', async () => {
    const { row } = await render();

    expect(row('Antes de dormir')?.disabled).toBe(false);
    expect(row('Manhã')?.disabled).toBe(true);
    expect(row('Manhã')?.textContent).toContain('Já está');
  });

  it('should add at the end keeping the custom targets, confirm and close', async () => {
    const { fixture, row, dialog } = await render();
    vi.useFakeTimers();

    row('Antes de dormir')?.click();
    fixture.detectChanges();

    const changes: RoutineChanges = {
      name: 'Antes de dormir',
      items: [
        { code: 'borboleta', goal: { measure: 'reps', sides: 'both', target: 8 } },
        { code: 'pombo', goal: null },
      ],
    };
    expect(updateRoutine).toHaveBeenCalledWith('noite', changes);
    expect(routinesSaved).toHaveBeenCalled();
    expect(row('Antes de dormir')?.textContent).toContain('Adicionado');
    expect(dialog()?.open).toBe(true);

    vi.advanceTimersByTime(ADDED_CONFIRMATION_MS);
    expect(dialog()?.open).toBe(false);
  });

  it('should keep the sheet open and warn when adding fails', async () => {
    updateRoutine.mockReturnValue(throwError(() => new Error('falhou')));
    const { fixture, element, row, dialog } = await render();

    row('Antes de dormir')?.click();
    await fixture.whenStable();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível');
    expect(row('Antes de dormir')?.disabled).toBe(false);
    expect(dialog()?.open).toBe(true);
  });

  it('should create a new routine already with the stretch', async () => {
    const { fixture, element } = await render();

    element.querySelector<HTMLButtonElement>('.new-button')?.click();
    await fixture.whenStable();
    const input = element.querySelector<HTMLInputElement>('app-new-routine-form input');
    input!.value = 'Pós-treino';
    input!.dispatchEvent(new Event('input'));
    element.querySelector('app-new-routine-form form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(createRoutine).toHaveBeenCalledWith({
      name: 'Pós-treino',
      items: [{ code: 'pombo', goal: null }],
    });
    expect(element.querySelector('app-new-routine-form')).toBeNull();
  });
});
