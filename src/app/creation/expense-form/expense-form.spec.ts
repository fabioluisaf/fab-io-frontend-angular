import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { provideAppLocale } from '../../core/locale';
import { Expense, NewExpense } from '../../expenses/expense';
import { ExpensesApi } from '../../expenses/expenses-api';
import { buildExpense } from '../../expenses/testing/expense-builder';
import { PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { PlanningGroups } from '../../planning/planning-groups';
import { ExpenseForm } from './expense-form';

function method(id: string, paymentType: PaymentMethod['paymentType'], usageCount: number) {
  return {
    id,
    name: id,
    paymentType,
    institution: { id: 'nu', name: 'Nubank', iconUrl: null, color: '#820AD1' },
    closingDay: null,
    dueDay: null,
    usageCount,
  } satisfies PaymentMethod;
}

describe('ExpenseForm', () => {
  let created: NewExpense[];
  let response: Subject<void>;
  let fixture: ComponentFixture<ExpenseForm>;
  let element: HTMLElement;
  let saved: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(async () => {
    created = [];
    response = new Subject<void>();
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        { provide: PlanningGroups, useValue: { names: signal(['Assinaturas', 'Patins']) } },
        {
          provide: ExpensesApi,
          useValue: {
            listCategories: () => of(['Lazer', 'Casa']),
            create: (expense: NewExpense) => {
              created.push(expense);
              return response;
            },
          },
        },
        {
          provide: PaymentMethodsApi,
          useValue: {
            list: () => of([method('pix', 'PIX', 2), method('credito', 'CREDITO', 9)]),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(ExpenseForm);
    saved = vi.fn<() => void>();
    fixture.componentInstance.saved.subscribe(saved);
    element = fixture.nativeElement;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should start on the day it was asked for', async () => {
    fixture.componentRef.setInput('initialDate', '2026-11-15');
    await fixture.whenStable();

    expect(element.querySelector('app-date-field .trigger')?.textContent?.trim()).toBe(
      '15 nov 2026',
    );
  });

  function type(selector: string, value: string): void {
    const input = element.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function chooseInstallments(count: number): void {
    element
      .querySelector<HTMLInputElement>('app-installment-count input[value="installments"]')!
      .click();
    fixture.detectChanges();
    [...element.querySelectorAll<HTMLButtonElement>('app-installment-count .chip')]
      .find((chip) => chip.textContent?.trim() === `${count}x`)!
      .click();
    fixture.detectChanges();
  }

  function installmentCount(): string | undefined {
    const picker = element.querySelector('app-installment-count');
    if (!picker) {
      return undefined;
    }
    const pressed = picker.querySelector('.chip[aria-pressed="true"]')?.textContent?.trim();
    if (pressed && pressed !== 'Outro') {
      return pressed.replace('x', '');
    }
    return picker.querySelector<HTMLInputElement>('.other-input')?.value ?? '1';
  }

  function submit(): void {
    element.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
  }

  it('should format the amount as money while typing digits', () => {
    type('.amount-input', '12345');

    expect(element.querySelector<HTMLInputElement>('.amount-input')!.value).toMatch(/R\$\s123,45/);
  });

  it('should preselect the most used method and offer installments only on credit', () => {
    const checked = element.querySelector<HTMLInputElement>('.method input:checked');
    expect(checked?.value).toBe('credito');
    expect(element.querySelector('app-installment-count')).not.toBeNull();

    element.querySelector<HTMLInputElement>('.method input[value="pix"]')!.click();
    fixture.detectChanges();
    expect(element.querySelector('app-installment-count')).toBeNull();
  });

  it('should start as realized and offer the optional date after switching to planned', () => {
    const realized = element.querySelector<HTMLInputElement>('[role="switch"]')!;
    expect(realized.checked).toBe(true);
    expect(element.textContent).not.toContain('opcional com a fatura');

    realized.click();
    fixture.detectChanges();

    expect(element.textContent).toContain('opcional com a fatura');
    expect(element.querySelector('app-group-field')).toBeNull();
  });

  it('should point out every missing field instead of saving', () => {
    submit();

    expect([...element.querySelectorAll('.field-error')].map((error) => error.textContent)).toEqual(
      ['Informe o nome do gasto.', 'Informe o valor.', 'Informe a categoria.'],
    );
    expect(created).toEqual([]);
  });

  it('should save an installment purchase and tell when it is done', () => {
    type('.amount-input', '90000');
    type('input[placeholder="Ex.: Mercado do mês"]', '  Geladeira ');
    chooseInstallments(3);
    [...element.querySelectorAll<HTMLButtonElement>('.categories .chip')]
      .find((chip) => chip.textContent?.trim() === 'Casa')!
      .click();
    fixture.detectChanges();
    expect(element.querySelector('.amount-detail')?.textContent).toMatch(/parcelas de R\$\s300,00/);

    submit();

    expect(created).toEqual([
      expect.objectContaining({
        name: 'Geladeira',
        amount: 900,
        category: 'Casa',
        paymentMethodId: 'credito',
        description: null,
        realized: true,
        installments: 3,
      }),
    ]);
    expect(fixture.componentInstance.saving()).toBe(true);

    response.next();
    response.complete();
    expect(saved).toHaveBeenCalledOnce();
  });

  it('should let each installment be edited, making the total their sum', () => {
    type('.amount-input', '10000');
    chooseInstallments(3);
    const parcels = () =>
      [...element.querySelectorAll<HTMLInputElement>('.parcel-input')].map((input) => input.value);
    expect(parcels().map((value) => value.replace(/\s/g, ' '))).toEqual([
      'R$ 33,34',
      'R$ 33,33',
      'R$ 33,33',
    ]);

    type('#' + element.querySelector('.parcel-input')!.id, '5000');

    expect(parcels()[0]).toMatch(/R\$\s50,00/);
    expect(element.querySelector<HTMLInputElement>('.amount-input')!.value).toMatch(/R\$\s116,66/);
    expect(element.querySelector('.amount-detail')?.textContent).toContain('valores ajustados');

    type('input[placeholder="Ex.: Mercado do mês"]', 'Sofá');
    type('input[placeholder="Ex.: Casa"]', 'Casa');
    submit();
    expect(created).toEqual([
      expect.objectContaining({ amount: 116.66, installmentAmounts: [50, 33.33, 33.33] }),
    ]);

    element.querySelector<HTMLButtonElement>('.split-evenly')!.click();
    fixture.detectChanges();
    expect(parcels()[0]).toMatch(/R\$\s38,90/);
  });

  function openDateField(label: string): HTMLElement {
    const field = [...element.querySelectorAll<HTMLElement>('app-date-field')].find(
      (candidate) => candidate.querySelector('.field-label')?.textContent === label,
    )!;
    field.querySelector<HTMLButtonElement>('.trigger')!.click();
    fixture.detectChanges();
    return field;
  }

  it('should hide the other methods while splitting into installments', () => {
    expect(element.querySelectorAll('.method').length).toBe(2);

    chooseInstallments(2);

    expect(
      [...element.querySelectorAll<HTMLInputElement>('.method input')].map((input) => input.value),
    ).toEqual(['credito']);
    expect(element.textContent).toContain('Compras parceladas só podem ser feitas no crédito.');
  });

  it('should let the user pick the invoice month only on credit', () => {
    type('.amount-input', '1000');
    type('input[placeholder="Ex.: Mercado do mês"]', 'Cinema');
    type('input[placeholder="Ex.: Casa"]', 'Lazer');
    const invoice = openDateField('Mês da fatura');
    invoice.querySelectorAll<HTMLButtonElement>('.month')[2].click();
    fixture.detectChanges();

    submit();

    expect(created[0].invoicePeriod).toMatch(/^\d{4}-03$/);

    element.querySelector<HTMLInputElement>('.method input[value="pix"]')!.click();
    fixture.detectChanges();
    expect(
      [...element.querySelectorAll('app-date-field .field-label')].map(
        (label) => label.textContent,
      ),
    ).toEqual(['Data']);
  });

  it('should list every used category in alphabetical order', () => {
    expect(
      [...element.querySelectorAll('.categories .chip')].map((chip) => chip.textContent?.trim()),
    ).toEqual(['Casa', 'Lazer']);
  });

  it('should filter the used categories while typing, without the browser suggestion list', () => {
    const input = element.querySelector<HTMLInputElement>('input[placeholder="Ex.: Casa"]')!;
    expect(input.hasAttribute('list')).toBe(false);
    expect(element.querySelector('datalist')).toBeNull();

    input.value = 'LAZ';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(
      [...element.querySelectorAll('.categories .chip')].map((chip) => chip.textContent?.trim()),
    ).toEqual(['Lazer']);

    input.value = 'Nova';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(element.querySelector('.categories')).toBeNull();
  });

  it('should move the caret to the end on the first click in the amount', () => {
    type('.amount-input', '12345');
    const amount = element.querySelector<HTMLInputElement>('.amount-input')!;
    (document.activeElement as HTMLElement | null)?.blur();

    amount.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    amount.focus();
    amount.setSelectionRange(1, 1);
    amount.click();
    expect(amount.selectionStart).toBe(amount.value.length);

    amount.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    amount.setSelectionRange(1, 1);
    amount.click();
    expect(amount.selectionStart).toBe(1);
  });

  it('should keep the form and explain when saving fails', () => {
    TestBed.inject(ExpensesApi).create = () => throwError(() => new Error('400'));
    type('.amount-input', '100');
    type('input[placeholder="Ex.: Mercado do mês"]', 'Café');
    type('input[placeholder="Ex.: Casa"]', 'Lazer');

    submit();

    expect(element.querySelector('.form-error')?.textContent).toContain(
      'Não foi possível salvar o gasto',
    );
    expect(saved).not.toHaveBeenCalled();
  });

  it('should copy an expense as a new one, asking for the date with the calendar open', async () => {
    TestBed.inject(ExpensesApi).loadForEdit = () =>
      of({
        name: 'Cinema',
        amount: 42.5,
        category: 'Lazer',
        paymentMethodId: 'credito',
        date: '2026-11-10',
        description: 'Com pipoca',
        realized: true,
        installments: 3,
        invoicePeriod: '2026-12',
        group: 'Patins',
      });
    fixture.componentRef.setInput('copyOf', buildExpense());
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(element.querySelector<HTMLInputElement>('.amount-input')!.value).toMatch(/R\$\s42,50/);
    expect(
      element
        .querySelector('app-date-field .trigger, app-date-field button')
        ?.getAttribute('aria-expanded'),
    ).toBe('true');
    expect(installmentCount()).toBe('3');

    submit();
    expect(created).toEqual([]);
    expect(element.querySelector('app-date-field .field-error')?.textContent).toBe(
      'Informe a data.',
    );
  });

  it('should copy a planned expense without its group', async () => {
    TestBed.inject(ExpensesApi).loadForEdit = () =>
      of({
        name: 'Roller Jam',
        amount: 30,
        category: 'Lazer',
        paymentMethodId: 'credito',
        date: '2026-11-10',
        description: null,
        realized: false,
        installments: 1,
        invoicePeriod: null,
        group: 'Patins',
      });
    fixture.componentRef.setInput('copyOf', buildExpense());
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(element.querySelector<HTMLInputElement>('[role="switch"]')!.checked).toBe(false);
    expect(element.querySelector('app-group-field')).toBeNull();

    openDateField('Mês da fatura').querySelectorAll<HTMLButtonElement>('.month')[5].click();
    fixture.detectChanges();
    submit();
    expect(created[0]).toMatchObject({ realized: false, date: null, group: null });
  });

  describe('when editing', () => {
    let updated: NewExpense[];

    async function renderEditing(installment: Expense['installment']): Promise<void> {
      updated = [];
      const api = TestBed.inject(ExpensesApi);
      api.loadForEdit = () =>
        of({
          name: 'Cinema',
          amount: 42.5,
          category: 'Lazer',
          paymentMethodId: installment ? 'credito' : 'pix',
          date: '2026-11-10',
          description: 'Com pipoca',
          realized: true,
          installments: installment ? installment.count : 1,
          invoicePeriod: null,
          group: 'Assinaturas',
        });
      api.update = (_: Expense, changes: NewExpense) => {
        updated.push(changes);
        return of(undefined);
      };
      fixture.componentRef.setInput('expense', buildExpense({ installment }));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    it('should start filled with the saved expense and keep it as a single expense', async () => {
      await renderEditing(null);

      expect(element.querySelector<HTMLInputElement>('.amount-input')!.value).toMatch(/R\$\s42,50/);
      expect(
        element.querySelector<HTMLInputElement>('input[placeholder="Ex.: Mercado do mês"]')!.value,
      ).toBe('Cinema');
      expect(element.querySelector<HTMLInputElement>('.method input:checked')?.value).toBe('pix');
      expect(element.querySelector('app-installment-count')).toBeNull();

      submit();

      expect(updated).toEqual([
        expect.objectContaining({
          name: 'Cinema',
          amount: 42.5,
          installments: 1,
          group: 'Assinaturas',
        }),
      ]);
      expect(saved).toHaveBeenCalledOnce();
    });

    it('should let a single expense on credit be split into installments', async () => {
      await renderEditing(null);
      element.querySelector<HTMLInputElement>('.method input[value="credito"]')!.click();
      fixture.detectChanges();

      chooseInstallments(3);
      submit();

      expect(updated).toEqual([
        expect.objectContaining({ paymentMethodId: 'credito', amount: 42.5, installments: 3 }),
      ]);
    });

    it('should let an installment purchase change its installments, only on credit', async () => {
      await renderEditing({ number: 1, count: 3, purchaseId: 'compra-1', purchaseAmount: 42.5 });

      expect(installmentCount()).toBe('3');
      expect(
        [...element.querySelectorAll<HTMLInputElement>('.method input')].map(
          (input) => input.value,
        ),
      ).toEqual(['credito']);
    });
  });
});
