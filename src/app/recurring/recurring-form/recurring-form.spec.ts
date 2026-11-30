import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideAppLocale } from '../../core/locale';
import { ExpensesApi } from '../../expenses/expenses-api';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { RecurringApi } from '../recurring-api';
import { buildRecurring } from '../testing/recurring-builder';
import { RecurringForm } from './recurring-form';

describe('RecurringForm', () => {
  let create: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<RecurringForm>;
  let element: HTMLElement;

  beforeEach(async () => {
    vi.useFakeTimers({ now: new Date(2026, 10, 30), toFake: ['Date'] });
    create = vi.fn(() => of(undefined));
    update = vi.fn(() => of(undefined));
    const institution = { id: 'nu', name: 'Nubank', iconUrl: null, color: null };
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        { provide: RecurringApi, useValue: { create, update } },
        { provide: ExpensesApi, useValue: { listCategories: () => of(['Casa']) } },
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
      start: '2026-11-30',
      end: null,
      automatic: true,
    });
  });

  it('should never launch an estimated amount by itself', async () => {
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
    expect(element.querySelector('.switch')).toBeNull();

    await submit();

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Luz',
        estimated: true,
        automatic: false,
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
