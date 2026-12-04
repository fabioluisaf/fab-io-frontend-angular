import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { Routine } from '../stretch';
import { StretchingApi } from '../stretching-api';
import { StretchingStore } from '../stretching-store';
import { RoutineDetailsForm } from './routine-details-form';

const ROUTINE: Routine = {
  id: 'r',
  name: 'Noite',
  icon: 'lua',
  coverUrl: null,
  seconds: 60,
  steps: [],
};

describe('RoutineDetailsForm', () => {
  async function render(routine: Routine = ROUTINE) {
    const api = {
      updateRoutine: vi.fn(() => of(routine)),
      setCoverIcon: vi.fn(() => of(routine)),
      setCoverPhoto: vi.fn(() => of(routine)),
      removeCover: vi.fn(() => of(routine)),
    };
    const store = { routinesSaved: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: StretchingApi, useValue: api },
        { provide: StretchingStore, useValue: store },
      ],
    });
    const fixture = TestBed.createComponent(RoutineDetailsForm);
    fixture.componentRef.setInput('routine', routine);
    const finished = vi.fn();
    fixture.componentInstance.finished.subscribe(finished);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const typeName = async (value: string) => {
      const field = element.querySelector<HTMLInputElement>('input.field-input')!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const submit = async () => {
      element.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      await fixture.whenStable();
    };
    const saveButton = () => element.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    return { fixture, element, api, store, finished, typeName, submit, saveButton };
  }

  it('should just close when nothing changed', async () => {
    const form = await render();

    await form.submit();

    expect(form.api.updateRoutine).not.toHaveBeenCalled();
    expect(form.finished).toHaveBeenCalled();
  });

  it('should not save an empty name and mark the field', async () => {
    const form = await render();

    await form.typeName('   ');
    await form.submit();

    expect(form.api.updateRoutine).not.toHaveBeenCalled();
    expect(form.element.querySelector('input.field-input')?.getAttribute('aria-invalid')).toBe(
      'true',
    );
  });

  it('should save the trimmed name and the chosen icon, then reload and close', async () => {
    const form = await render();

    await form.typeName('  Manhã ');
    form.element.querySelector<HTMLButtonElement>('.icon-option[aria-pressed="false"]')!.click();
    await form.fixture.whenStable();
    await form.submit();

    expect(form.api.updateRoutine).toHaveBeenCalledWith('r', { name: 'Manhã', items: [] });
    expect(form.api.setCoverIcon).toHaveBeenCalledWith('r', expect.any(String));
    expect(form.store.routinesSaved).toHaveBeenCalled();
    expect(form.finished).toHaveBeenCalled();
  });

  it('should remove the cover when it had one', async () => {
    const form = await render();

    form.element.querySelector<HTMLButtonElement>('.remove-cover')!.click();
    await form.fixture.whenStable();
    await form.submit();

    expect(form.api.removeCover).toHaveBeenCalledWith('r');
  });

  it('should show saving while it waits and release the button when done', async () => {
    const form = await render();
    const response = new Subject<Routine>();
    form.api.updateRoutine.mockReturnValue(response);

    await form.typeName('Manhã');
    await form.submit();
    expect(form.saveButton().disabled).toBe(true);
    expect(form.saveButton().textContent?.trim()).toBe('Salvando…');

    response.next(ROUTINE);
    response.complete();
    await form.fixture.whenStable();
    expect(form.saveButton().disabled).toBe(false);
  });

  it('should tell when saving fails and allow trying again', async () => {
    const form = await render();
    form.api.updateRoutine.mockReturnValue(throwError(() => new Error()));

    await form.typeName('Manhã');
    await form.submit();

    expect(form.element.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível salvar',
    );
    expect(form.saveButton().disabled).toBe(false);
    expect(form.finished).not.toHaveBeenCalled();
  });

  it('should tell when the chosen photo cannot be prepared', async () => {
    const form = await render();
    const field = form.element.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(field, 'files', { value: [new File(['x'], 'capa.txt')] });

    field.dispatchEvent(new Event('change'));
    await new Promise((resolve) => setTimeout(resolve));
    await form.fixture.whenStable();

    expect(form.element.querySelector('[role="alert"]')).not.toBeNull();
    expect(form.element.querySelector('.photo-choice')?.textContent).toContain('Escolher foto');
    expect(form.saveButton().disabled).toBe(false);
  });
});
