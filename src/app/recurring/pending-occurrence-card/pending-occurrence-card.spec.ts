import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { DataChanges } from '../../core/data-changes';
import { EditRequests } from '../../core/edit-requests';
import { provideAppLocale } from '../../core/locale';
import { ExpensesApi } from '../../expenses/expenses-api';
import { buildExpense } from '../../expenses/testing/expense-builder';
import { Recurring } from '../recurring';
import { RecurringApi } from '../recurring-api';
import { buildRecurring } from '../testing/recurring-builder';
import { PendingOccurrenceCard } from './pending-occurrence-card';

describe('PendingOccurrenceCard', () => {
  const api = { launch: vi.fn(), link: vi.fn(), skip: vi.fn() };

  beforeEach(() => {
    HTMLElement.prototype.hidePopover ??= vi.fn();
    vi.useFakeTimers({ now: new Date(2026, 10, 30), toFake: ['Date'] });
    Object.values(api).forEach((request) => request.mockReset().mockReturnValue(of(undefined)));
    const installment = { number: 1, count: 2, purchaseId: 'x', purchaseAmount: 10 };
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        { provide: RecurringApi, useValue: api },
        {
          provide: ExpensesApi,
          useValue: {
            list: () =>
              of({
                items: [buildExpense({ id: 'gasto' }), buildExpense({ id: 'p', installment })],
              }),
          },
        },
      ],
    });
  });

  afterEach(() => vi.useRealTimers());

  async function render(recurring: Partial<Recurring>, date: string, automatic = false) {
    const fixture = TestBed.createComponent(PendingOccurrenceCard);
    const occurrence = { recurring: buildRecurring(recurring), date, automatic };
    fixture.componentRef.setInput('occurrence', occurrence);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const click = async (label: string) => {
      [...element.querySelectorAll('button')]
        .find((button) => button.textContent?.trim() === label)!
        .click();
      await fixture.whenStable();
    };
    return { fixture, element, click };
  }

  it('should ask to confirm a late estimated amount before launching it', async () => {
    const { fixture, element, click } = await render(
      { name: 'Luz', amount: 180, estimated: true, automatic: false },
      '2026-11-28',
    );
    expect(element.querySelector('.status')?.textContent?.trim()).toBe('Atrasado 2 dias');
    expect(element.querySelector('.amount')?.textContent).toMatch(/~R\$\s180,00/);
    expect(element.classList).toContain('attention');

    await click('Confirmar valor');
    expect(api.launch).not.toHaveBeenCalled();
    const amount = element.querySelector<HTMLInputElement>('.amount-input')!;
    document.body.append(element);
    amount.focus();
    expect([amount.selectionStart, amount.selectionEnd]).toEqual([0, amount.value.length]);
    element.remove();
    amount.value = '17540';
    amount.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    await click('Lançar gasto');

    expect(api.launch).toHaveBeenCalledWith('internet', '2026-11-28', 175.4, '2026-11-28');
    expect(TestBed.inject(DataChanges).recurring()).toBe(1);
  });

  it('should wait for the user when a date no longer launches by itself', async () => {
    const { element } = await render({ automatic: true }, '2026-11-30', false);

    expect(element.querySelector('.status')?.textContent?.trim()).toBe('É hoje');
    expect(element.querySelector('.details')?.textContent).not.toContain('Automático');
    expect(element.querySelectorAll('.actions .chip')).toHaveLength(3);
  });

  it('should ask to edit the recurring, without offering to delete it', async () => {
    const { element, click } = await render({}, '2026-12-05');
    expect(element.querySelector('.menu')?.textContent).not.toContain('Excluir');

    await click('Editar');
    expect(TestBed.inject(EditRequests).request()).toMatchObject({ kind: 'recurring' });
  });

  it('should tell when it launches by itself and let the user skip it from the menu', async () => {
    const { element, click } = await render({}, '2026-12-05', true);
    expect(element.querySelector('.details')?.textContent).toContain('Automático');
    expect(element.querySelector('.status')).toBeNull();
    expect(element.querySelector('.actions')).toBeNull();
    expect(element.classList).not.toContain('attention');

    await click('Pular');
    expect(api.skip).toHaveBeenCalledWith('internet', '2026-12-05');
  });

  it('should link an expense that is not an installment', async () => {
    const { element, click } = await render({ automatic: false }, '2026-11-30');
    await click('Já lancei');
    const results = element.querySelectorAll<HTMLButtonElement>('.result');
    expect(results).toHaveLength(1);

    results[0].click();
    expect(api.link).toHaveBeenCalledWith('internet', '2026-11-30', 'gasto');
  });

  it('should keep the card and explain when saving fails', async () => {
    api.skip.mockReturnValue(throwError(() => new Error('offline')));
    const { element, click } = await render({}, '2026-12-05');

    await click('Pular');

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível');
    expect(TestBed.inject(DataChanges).recurring()).toBe(0);
  });
});
