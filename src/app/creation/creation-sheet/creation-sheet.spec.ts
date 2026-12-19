import { ComponentFixture, DeferBlockState, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { DataChanges } from '../../core/data-changes';
import { EditRequests } from '../../core/edit-requests';
import { ExpensesApi } from '../../expenses/expenses-api';
import { InstitutionsApi } from '../../payment-methods/institutions-api';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { buildRecurring } from '../../recurring/testing/recurring-builder';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { CreationSheet } from './creation-sheet';

const LOADING_MINIMUM_MS = 250;

describe('CreationSheet', () => {
  let restoreDialogs: () => void;

  beforeEach(() => {
    restoreDialogs = stubDialogs();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ExpensesApi,
          useValue: { listCategories: () => of([]), create: () => of(undefined) },
        },
        {
          provide: PaymentMethodsApi,
          useValue: { list: () => of([]), create: () => of(undefined) },
        },
        {
          provide: InstitutionsApi,
          useValue: { list: () => of([]), create: () => of(undefined) },
        },
      ],
    });
  });

  afterEach(() => restoreDialogs());

  async function renderDeferred(fixture: ComponentFixture<CreationSheet>): Promise<void> {
    for (const block of await fixture.getDeferBlocks()) {
      await block.render(DeferBlockState.Complete);
    }
    await new Promise((resolve) => setTimeout(resolve, LOADING_MINIMUM_MS));
    fixture.detectChanges();
  }

  async function openSheet() {
    const fixture = TestBed.createComponent(CreationSheet);
    fixture.detectChanges();
    TestBed.inject(EditRequests).newExpense();
    TestBed.tick();
    await fixture.whenStable();
    fixture.detectChanges();
    await renderDeferred(fixture);
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('should open as a window with the focus on the name on wide screens', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const focus = vi.spyOn(HTMLInputElement.prototype, 'focus');

    try {
      const { element } = await openSheet();

      expect(element.querySelector('dialog')?.classList).toContain('windowed');
      expect(element.querySelector('.sheet-handle')).toBeNull();
      expect(element.querySelector('.sheet-close')?.getAttribute('aria-label')).toBe('Fechar');
      expect(focus.mock.contexts).toContain(element.querySelector('.name-input'));
    } finally {
      focus.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('should open with only the new expense form and its save button', async () => {
    const { element } = await openSheet();

    expect(element.querySelector('.title')?.textContent).toBe('Novo gasto');
    expect(element.querySelector('.tabs')).toBeNull();
    expect(element.querySelector('app-expense-form')).not.toBeNull();
    expect(element.querySelector('app-recurring-form')).toBeNull();
    expect(element.querySelector('.floating-save')?.getAttribute('form')).toBe(
      element.querySelector('app-expense-form form')?.id,
    );
    expect(element.querySelector('.floating-save')?.textContent?.trim()).toBe('Salvar');
    expect(element.querySelector('dialog')?.classList).not.toContain('expanded');
    expect(TestBed.inject(ControlBarState).hidden()).toBe(true);
  });

  it('should close and announce the change after saving an expense', async () => {
    const { fixture, element } = await openSheet();

    fixture.debugElement
      .query((node) => node.name === 'app-expense-form')
      .triggerEventHandler('saved');
    fixture.detectChanges();

    expect(TestBed.inject(DataChanges).expenses()).toBe(1);
    expect(element.querySelector('dialog')?.open).toBe(false);
    expect(TestBed.inject(ControlBarState).hidden()).toBe(false);
  });

  it('should start with a fresh form every time it opens', async () => {
    const { fixture, element } = await openSheet();
    const firstForm = element.querySelector('app-expense-form');

    element.querySelector('dialog')!.close();
    fixture.detectChanges();
    TestBed.inject(EditRequests).newExpense();
    TestBed.tick();
    await fixture.whenStable();
    fixture.detectChanges();
    await renderDeferred(fixture);

    expect(element.querySelector('app-expense-form')).not.toBeNull();
    expect(element.querySelector('app-expense-form')).not.toBe(firstForm);
  });

  it('should open the matching form when an edit is requested', async () => {
    const fixture = TestBed.createComponent(CreationSheet);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    TestBed.inject(EditRequests).editRecurring(buildRecurring());
    TestBed.tick();
    await fixture.whenStable();
    fixture.detectChanges();
    await renderDeferred(fixture);

    expect(element.querySelector('.title')?.textContent).toBe('Editar recorrente');
    expect(element.querySelector('app-recurring-form')).not.toBeNull();
    expect(element.querySelector('app-expense-form')).toBeNull();
    expect(element.querySelector('.floating-save')?.closest('app-recurring-form')).not.toBeNull();
    expect(TestBed.inject(EditRequests).request()).toBeNull();

    fixture.debugElement
      .query((node) => node.name === 'app-recurring-form')
      .triggerEventHandler('saved');
    fixture.detectChanges();

    expect(TestBed.inject(DataChanges).recurring()).toBe(1);
    expect(element.querySelector('dialog')?.open).toBe(false);
  });
});
