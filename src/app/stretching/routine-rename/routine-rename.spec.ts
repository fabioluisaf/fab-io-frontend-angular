import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { Routine } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';
import { RoutineRename } from './routine-rename';

const ROUTINE: Routine = {
  id: 'r',
  name: 'Noite',
  icon: null,
  coverUrl: null,
  seconds: 0,
  steps: [],
};

describe('RoutineRename', () => {
  let host: HTMLElement | null = null;

  async function render() {
    const api = { updateRoutine: vi.fn(() => of(ROUTINE)) };
    const store = { routinesSaved: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: StretchingApi, useValue: api },
        { provide: StretchingStore, useValue: store },
      ],
    });
    const fixture = TestBed.createComponent(RoutineRename);
    fixture.componentRef.setInput('routine', ROUTINE);
    const finished = vi.fn();
    fixture.componentInstance.finished.subscribe(finished);
    host = fixture.nativeElement;
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const input = () => element.querySelector<HTMLInputElement>('input')!;
    const typeName = async (value: string) => {
      input().value = value;
      input().dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const submit = async () => {
      element.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      await fixture.whenStable();
    };
    const saveButton = () => element.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    return { fixture, element, api, store, finished, input, typeName, submit, saveButton };
  }

  afterEach(() => host?.remove());

  it('should just close when the name did not change', async () => {
    const form = await render();

    await form.submit();

    expect(form.api.updateRoutine).not.toHaveBeenCalled();
    expect(form.finished).toHaveBeenCalled();
  });

  it('should keep an empty name open, marked and focused', async () => {
    const form = await render();

    await form.typeName('  ');
    form.input().blur();
    await form.submit();

    expect(form.api.updateRoutine).not.toHaveBeenCalled();
    expect(form.input().getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(form.input());
  });

  it('should save the trimmed name, reload the routines and close', async () => {
    const form = await render();

    await form.typeName(' Manhã ');
    await form.submit();

    expect(form.api.updateRoutine).toHaveBeenCalledWith('r', { name: 'Manhã', items: [] });
    expect(form.store.routinesSaved).toHaveBeenCalled();
    expect(form.finished).toHaveBeenCalled();
  });

  it('should disable the buttons while saving and release them when done', async () => {
    const form = await render();
    const response = new Subject<Routine>();
    form.api.updateRoutine.mockReturnValue(response);

    await form.typeName('Manhã');
    await form.submit();
    expect(form.saveButton().disabled).toBe(true);

    response.next(ROUTINE);
    response.complete();
    await form.fixture.whenStable();
    expect(form.saveButton().disabled).toBe(false);
  });

  it('should tell when renaming fails', async () => {
    const form = await render();
    form.api.updateRoutine.mockReturnValue(throwError(() => new Error()));

    await form.typeName('Manhã');
    await form.submit();

    expect(form.element.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível renomear',
    );
    expect(form.saveButton().disabled).toBe(false);
    expect(form.finished).not.toHaveBeenCalled();
  });
});
