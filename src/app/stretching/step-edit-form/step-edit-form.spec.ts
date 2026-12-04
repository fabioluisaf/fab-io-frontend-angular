import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Routine, Stretch } from '../stretch';
import { StretchingStore } from '../stretching-store';
import { StepEditForm } from './step-edit-form';

const POMBO: Stretch = {
  code: 'pombo',
  area: 'GLUTEOS',
  name: 'Pombo',
  description: 'Desça o quadril.',
  measure: 'time',
  sides: 'each',
  target: 30,
  customized: false,
  customPhoto: false,
  imageUrl: null,
};

const ROUTINE: Routine = {
  id: 'r',
  name: 'Noite',
  icon: null,
  coverUrl: null,
  seconds: 60,
  steps: [{ stretch: POMBO, measure: 'time', sides: 'each', target: 30, customTarget: false }],
};

describe('StepEditForm', () => {
  async function render() {
    const store = { catalogSaved: vi.fn(), routinesSaved: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: StretchingStore, useValue: store },
      ],
    });
    const fixture = TestBed.createComponent(StepEditForm);
    fixture.componentRef.setInput('routine', ROUTINE);
    fixture.componentRef.setInput('index', 0);
    const finished = vi.fn();
    fixture.componentInstance.finished.subscribe(finished);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const type = async (selector: string, value: string) => {
      const field = element.querySelector<HTMLInputElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const submit = async () => {
      element.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    const http = TestBed.inject(HttpTestingController);
    return { element, type, submit, http, store, finished, fixture };
  }

  it('should save the name for the user and reload the catalog', async () => {
    const form = await render();

    await form.type('input.field-input', 'Pombo deitado');
    await form.submit();

    const request = form.http.expectOne('/api/alongamentos/catalogo/pombo');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(
      expect.objectContaining({ nome: 'Pombo deitado', descricao: 'Desça o quadril.', meta: 30 }),
    );
    request.flush({ dados: {} });

    expect(form.store.catalogSaved).toHaveBeenCalled();
    expect(form.finished).toHaveBeenCalled();
    form.http.verify();
  });

  it('should change only this routine when just the target changes', async () => {
    const form = await render();

    form.element.querySelector<HTMLButtonElement>('[aria-label="Aumentar meta"]')!.click();
    await form.fixture.whenStable();
    await form.submit();

    const request = form.http.expectOne('/api/alongamentos/rotinas/r');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.itens[0]).toEqual(
      expect.objectContaining({ alongamento: 'pombo', meta: 35, lados: 'UNILATERAL' }),
    );
    request.flush({
      dados: { id: 'r', nome: 'Noite', icone: null, capaVersao: null, segundos: 65, etapas: [] },
    });

    expect(form.store.routinesSaved).toHaveBeenCalled();
    expect(form.store.catalogSaved).not.toHaveBeenCalled();
    form.http.verify();
  });

  it('should not save without a name', async () => {
    const form = await render();

    await form.type('input.field-input', '  ');
    await form.submit();

    expect(form.element.querySelector('.field-error')?.textContent).toContain('Informe o nome.');
    expect(form.finished).not.toHaveBeenCalled();
    form.http.verify();
  });

  it('should close without requests when nothing changed', async () => {
    const form = await render();

    await form.submit();

    expect(form.finished).toHaveBeenCalled();
    form.http.verify();
  });

  it('should tell when the chosen photo cannot be prepared', async () => {
    const form = await render();
    const field = form.element.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(field, 'files', { value: [new File(['x'], 'foto.txt')] });

    field.dispatchEvent(new Event('change'));
    await new Promise((resolve) => setTimeout(resolve));
    await form.fixture.whenStable();

    expect(form.element.querySelector('[role="alert"]')).not.toBeNull();
    expect(form.element.querySelector('label.photo-button')?.textContent).toContain(
      'Escolher foto',
    );
    form.http.verify();
  });
});
