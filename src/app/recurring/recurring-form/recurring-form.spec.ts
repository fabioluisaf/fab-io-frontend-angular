import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideAppLocale } from '../../core/locale';
import { ExpensesApi } from '../../expenses/expenses-api';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { PlanningGroups } from '../../planning/planning-groups';
import { RecurringApi } from '../recurring-api';
import { buildRecurring } from '../testing/recurring-builder';
import { RecurringForm } from './recurring-form';

describe('RecurringForm', () => {
  let create: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let createExpense: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<RecurringForm>;
  let element: HTMLElement;

  beforeEach(async () => {
    vi.useFakeTimers({ now: new Date(2026, 10, 30), toFake: ['Date'] });
    create = vi.fn(() => of(undefined));
    update = vi.fn(() => of(undefined));
    createExpense = vi.fn(() => of(undefined));
    const institution = { id: 'nu', name: 'Nubank', iconUrl: null, color: null };
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        { provide: RecurringApi, useValue: { create, update } },
        { provide: PlanningGroups, useValue: { names: signal(['Assinaturas', 'Patins']) } },
        {
          provide: ExpensesApi,
          useValue: { listCategories: () => of(['Casa']), create: createExpense },
        },
        {
          provide: PaymentMethodsApi,
          useValue: {
            list: () =>
              of([
                {
                  id: 'credito',
                  name: 'Cartão',
                  paymentType: 'CREDITO',
                  institution,
                  usageCount: 9,
                },
                { id: 'pix', name: 'Pix', paymentType: 'PIX', institution, usageCount: 1 },
              ]),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(RecurringForm);
    element = fixture.nativeElement;
  });

  afterEach(() => vi.useRealTimers());

  async function type(selector: string, value: string): Promise<void> {
    const input = element.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function choose(label: string): Promise<void> {
    [...element.querySelectorAll<HTMLLabelElement>('label.option')]
      .find((option) => option.textContent?.trim() === label)!
      .querySelector('input')!
      .click();
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    element.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
  }

  it('should create a monthly fixed expense that launches by itself', async () => {
    await fixture.whenStable();
    await choose('Mensal');
    await submit();
    expect(create).not.toHaveBeenCalled();

    await type('.amount-input', '9990');
    await type('input[placeholder="Ex.: Internet"]', ' Internet ');
    await type('input[placeholder="Ex.: Casa"]', 'Casa');
    await submit();

    expect(create).toHaveBeenCalledWith({
      name: 'Internet',
      amount: 99.9,
      estimated: false,
      category: 'Casa',
      paymentMethodId: 'credito',
      description: null,
      frequency: 'MENSAL',
      interval: 1,
      weekdays: [],
      start: '2026-11-30',
      end: null,
      group: null,
    });
  });

  function toggleWeekday(label: string): Promise<void> {
    element.querySelector<HTMLButtonElement>(`.weekday[aria-label="${label}"]`)!.click();
    return fixture.whenStable();
  }

  it('should plan something that happens only once', async () => {
    await fixture.whenStable();
    expect(element.querySelector<HTMLInputElement>('input[value="UMA_VEZ"]')!.checked).toBe(true);
    expect(element.textContent).not.toContain('Termina em');

    await type('.amount-input', '25000');
    await type('input[placeholder="Ex.: Internet"]', '1Password');
    await type('input[placeholder="Ex.: Casa"]', 'Casa');
    expect(element.querySelector('app-group-field')).toBeNull();
    await submit();

    expect(create).not.toHaveBeenCalled();
    expect(createExpense).toHaveBeenCalledWith({
      name: '1Password',
      amount: 250,
      category: 'Casa',
      paymentMethodId: 'credito',
      description: null,
      group: null,
      date: '2026-11-30',
      realized: false,
      installments: 1,
      invoicePeriod: null,
      plannedMonth: null,
      installmentAmounts: null,
    });
  });

  async function fillOnce(): Promise<void> {
    await fixture.whenStable();
    await type('.amount-input', '30000');
    await type('input[placeholder="Ex.: Internet"]', 'Notebook');
    await type('input[placeholder="Ex.: Casa"]', 'Casa');
  }

  async function chooseInstallments(count: number): Promise<void> {
    element
      .querySelector<HTMLInputElement>('app-installment-count input[value="installments"]')!
      .click();
    await fixture.whenStable();
    [...element.querySelectorAll<HTMLButtonElement>('app-installment-count .chip')]
      .find((chip) => chip.textContent?.trim() === `${count}x`)!
      .click();
    await fixture.whenStable();
  }

  async function click(selector: string): Promise<void> {
    element.querySelector<HTMLButtonElement>(selector)!.click();
    await fixture.whenStable();
  }

  async function openDateField(label: string): Promise<HTMLElement> {
    const field = [...element.querySelectorAll<HTMLElement>('app-date-field')].find(
      (candidate) => candidate.querySelector('.field-label')?.textContent === label,
    )!;
    field.querySelector<HTMLButtonElement>('.trigger')!.click();
    await fixture.whenStable();
    return field;
  }

  function shortcutLabels(field: HTMLElement): (string | undefined)[] {
    return [...field.querySelectorAll('.shortcuts .chip')].map((chip) => chip.textContent?.trim());
  }

  it('should plan a credit expense without date once its invoice is chosen', async () => {
    await fillOnce();
    const date = await openDateField('Data');
    [...date.querySelectorAll<HTMLButtonElement>('.shortcuts .chip')]
      .find((chip) => chip.textContent?.trim() === 'Sem data')!
      .click();
    await submit();
    expect(element.textContent).toContain('Escolha data ou fatura.');
    expect(createExpense).not.toHaveBeenCalled();

    const invoice = await openDateField('Mês da fatura');
    invoice.querySelectorAll<HTMLButtonElement>('.month')[5].click();
    await submit();

    expect(createExpense).toHaveBeenCalledWith(
      expect.objectContaining({ realized: false, date: null, invoicePeriod: '2026-06' }),
    );
  });

  it('should plan an installment purchase with its own amounts, only on credit and with a date', async () => {
    await fillOnce();
    await chooseInstallments(2);
    expect(element.querySelector('.amount-detail')?.textContent).toMatch(/parcelas de R\$\s150,00/);
    expect(element.querySelector('app-group-field')).toBeNull();
    expect(element.querySelectorAll('.method')).toHaveLength(1);
    expect(shortcutLabels(await openDateField('Data'))).not.toContain('Sem data');

    await type('.parcel-input', '20000');
    await submit();

    expect(createExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 350,
        realized: false,
        installments: 2,
        installmentAmounts: [200, 150],
      }),
    );
  });

  it('should offer installments and the invoice only once and on credit', async () => {
    await fillOnce();
    await chooseInstallments(2);
    await choose('Mensal');
    expect(element.querySelector('app-installments-field')).toBeNull();
    expect(element.querySelector('app-invoice-month-field')).toBeNull();
    await type('input[placeholder="Ex.: Assinaturas"]', 'Casa');
    expect(element.querySelectorAll('.method')).toHaveLength(2);

    await click('.method input[value="pix"]');
    await choose('Uma vez');
    expect(element.querySelector('app-installments-field')).toBeNull();
    expect(element.querySelector('app-invoice-month-field')).toBeNull();

    await submit();
    expect(createExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentMethodId: 'pix',
        installments: 1,
        invoicePeriod: null,
        plannedMonth: null,
        group: null,
      }),
    );
  });

  it('should plan an expense without date for the chosen month outside the credit', async () => {
    await fillOnce();
    await click('.method input[value="pix"]');
    const date = await openDateField('Data');
    [...date.querySelectorAll<HTMLButtonElement>('.shortcuts .chip')]
      .find((chip) => chip.textContent?.trim() === 'Sem data')!
      .click();
    await fixture.whenStable();
    createExpense.mockClear();
    await submit();
    expect(element.textContent).toContain('Escolha data ou mês.');
    expect(createExpense).not.toHaveBeenCalled();

    const month = await openDateField('Mês');
    month.querySelectorAll<HTMLButtonElement>('.month')[5].click();
    await submit();

    expect(createExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentMethodId: 'pix',
        date: null,
        invoicePeriod: null,
        plannedMonth: expect.stringMatching(/^\d{4}-06$/),
      }),
    );
  });

  it('should start without date in the month it was asked for', async () => {
    fixture.componentRef.setInput('initialMonth', '2027-02');
    await fixture.whenStable();
    await click('.method input[value="pix"]');

    expect(element.textContent).toContain('fev 2027');
  });

  it('should repeat on the chosen weekdays and keep at least one', async () => {
    await fixture.whenStable();
    await choose('Semanal');
    await toggleWeekday('Segunda-feira');
    expect(element.querySelectorAll('.weekday[aria-pressed="true"]')).toHaveLength(1);

    await toggleWeekday('Sábado');
    await toggleWeekday('Quarta-feira');
    await toggleWeekday('Segunda-feira');
    expect(element.textContent).toContain('A primeira vez será quarta-feira, 02/12/2026.');

    await type('.amount-input', '3000');
    await type('input[placeholder="Ex.: Internet"]', 'Roller Jam');
    await type('input[placeholder="Ex.: Casa"]', 'Patins');
    await submit();

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ frequency: 'SEMANAL', weekdays: ['QUARTA', 'SABADO'] }),
    );
  });

  it('should copy a recurring as a new one, asking for the date with the calendar open', async () => {
    fixture.componentRef.setInput(
      'copyOf',
      buildRecurring({
        name: 'Roller Jam',
        amount: 40,
        estimated: true,
        description: 'Entrada',
        group: 'Patins',
        frequency: 'SEMANAL',
        interval: 2,
        weekdays: ['QUARTA', 'SABADO'],
        start: '2026-11-04',
        end: '2026-12-31',
      }),
    );
    await fixture.whenStable();
    expect(element.querySelector('app-date-field .trigger')?.getAttribute('aria-expanded')).toBe(
      'true',
    );

    await submit();
    expect(create).not.toHaveBeenCalled();
    expect(element.querySelector('app-date-field .field-error')?.textContent).toBe(
      'Informe a data.',
    );

    [...element.querySelectorAll<HTMLButtonElement>('.shortcuts .chip')]
      .find((chip) => chip.textContent?.trim() === 'Hoje')!
      .click();
    await submit();

    expect(update).not.toHaveBeenCalled();
    expect(create).toHaveBeenCalledWith({
      name: 'Roller Jam',
      amount: 40,
      estimated: true,
      category: 'Casa',
      paymentMethodId: 'pix',
      description: 'Entrada',
      frequency: 'SEMANAL',
      interval: 2,
      weekdays: ['QUARTA', 'SABADO'],
      start: '2026-11-30',
      end: null,
      group: 'Patins',
    });
  });

  it('should start over when only the weekdays change', async () => {
    fixture.componentRef.setInput(
      'recurring',
      buildRecurring({
        frequency: 'SEMANAL',
        weekdays: ['QUARTA'],
        start: '2026-11-04',
        nextDate: '2026-12-02',
      }),
    );
    await fixture.whenStable();
    expect(element.textContent).not.toContain('Uma vez');

    await toggleWeekday('Sábado');
    await submit();

    expect(update).toHaveBeenLastCalledWith(
      'internet',
      expect.objectContaining({ weekdays: ['QUARTA', 'SABADO'], start: '2026-12-02' }),
    );
  });

  it('should offer only the repetitions when it creates only recurring ones', async () => {
    fixture.componentRef.setInput('onlyRecurring', true);
    await fixture.whenStable();

    expect(element.querySelector('input[value="UMA_VEZ"]')).toBeNull();
    expect(element.querySelector<HTMLInputElement>('input[value="MENSAL"]')!.checked).toBe(true);
  });

  it('should start on the day it was asked for', async () => {
    fixture.componentRef.setInput('initialDate', '2026-12-20');
    await fixture.whenStable();

    expect(element.querySelector('app-date-field .trigger')?.textContent?.trim()).toBe(
      '20 dez 2026',
    );
  });

  it('should plan an estimated suggestion on its next date', async () => {
    fixture.componentRef.setInput('suggestion', {
      name: 'Luz',
      amount: 180,
      estimated: true,
      category: 'Casa',
      paymentMethodId: 'pix',
      frequency: 'MENSAL',
      nextDate: '2026-12-10',
      times: 6,
    });
    await fixture.whenStable();

    await submit();

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Luz',
        estimated: true,
        paymentMethodId: 'pix',
        start: '2026-12-10',
      }),
    );
  });

  it('should keep the original start while the repetition stays the same', async () => {
    const recurring = buildRecurring({ start: '2026-01-31', nextDate: '2026-12-31' });
    fixture.componentRef.setInput('recurring', recurring);
    await fixture.whenStable();
    await type('.amount-input', '10990');
    await submit();

    expect(update).toHaveBeenLastCalledWith(
      'internet',
      expect.objectContaining({ amount: 109.9, start: '2026-01-31', paymentMethodId: 'pix' }),
    );
  });

  it('should start over from the next date when the repetition changes', async () => {
    const recurring = buildRecurring({ start: '2026-01-31', nextDate: '2026-12-31' });
    fixture.componentRef.setInput('recurring', recurring);
    await fixture.whenStable();
    await choose('Anual');
    expect(element.textContent).toContain('A repetição recomeça nessa data.');
    await submit();

    expect(update).toHaveBeenLastCalledWith(
      'internet',
      expect.objectContaining({ frequency: 'ANUAL', start: '2026-12-31' }),
    );
  });
});
