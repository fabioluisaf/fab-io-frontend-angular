import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EditRequests } from '../../core/edit-requests';
import { provideAppLocale } from '../../core/locale';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { RecurringApi } from '../recurring-api';
import { buildRecurring } from '../testing/recurring-builder';
import { RecurringPanel } from './recurring-panel';

describe('RecurringPanel', () => {
  let restoreDialogs: () => void;
  const suggestion = {
    name: 'Spotify',
    amount: 21.9,
    estimated: false,
    category: 'Lazer',
    paymentMethodId: 'pix',
    frequency: 'MENSAL' as const,
    nextDate: '2026-12-12',
    times: 6,
  };
  const recurring = [
    buildRecurring({
      amount: 100,
      increase: { previous: 90, current: 100, date: '2026-11-05' },
    }),
    buildRecurring({
      id: 'luz',
      name: 'Luz',
      amount: 180,
      estimated: true,
      automatic: false,
      pending: 1,
    }),
    buildRecurring({ id: 'seguro', name: 'Seguro', amount: 1200, frequency: 'ANUAL' }),
  ];
  const remove = vi.fn(() => of(undefined));

  beforeEach(() => {
    restoreDialogs = stubDialogs();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        {
          provide: RecurringApi,
          useValue: {
            list: () => of(recurring),
            listPending: () =>
              of([
                { recurringId: 'luz', date: '2020-11-10' },
                { recurringId: 'internet', date: '2999-12-05' },
              ]),
            listSuggestions: () => of([suggestion]),
            delete: remove,
          },
        },
      ],
    });
  });

  afterEach(() => {
    restoreDialogs();
    localStorage.clear();
  });

  async function render() {
    const fixture = TestBed.createComponent(RecurringPanel);
    await fixture.whenStable();
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const text = (selector: string) =>
      [...element.querySelectorAll(selector)].map((item) =>
        item.textContent?.replace(/\s+/g, ' ').trim(),
      );
    return { fixture, element, text };
  }

  it('should group them by frequency with their costs, pending dates and price increases', async () => {
    const { element, text } = await render();

    expect(text('.costs dd')).toEqual(['R$ 380,00', 'R$ 4.560,00']);
    expect(text('.group-title')).toEqual([
      'Precisa de você 1',
      'Próximos 30 dias 1',
      'Sugestões pelo histórico 1',
      'Mensais 2',
      'Anuais 1',
    ]);
    expect(element.querySelector('app-pending-occurrence-card')?.textContent).toContain('Luz');
    expect(element.querySelector('.upcoming app-pending-occurrence-card')?.textContent).toContain(
      'Internet',
    );
    expect(text('.increase')).toEqual(['Subiu de R$ 90,00 para R$ 100,00 em 05/11/2026']);
  });

  it('should add a suggestion through the form and remember the dismissed ones', async () => {
    const { fixture, element } = await render();
    const [add, dismiss] = element.querySelectorAll<HTMLButtonElement>('.suggestion .chip');

    add.click();
    expect(TestBed.inject(EditRequests).request()).toEqual({
      kind: 'new-recurring',
      suggestion,
    });

    dismiss.click();
    await fixture.whenStable();
    expect(element.querySelector('.suggestion')).toBeNull();

    const again = await render();
    expect(again.element.querySelector('.suggestion')).toBeNull();
  });

  it('should confirm before deleting and say the launched expenses stay', async () => {
    const { fixture, element } = await render();

    fixture.componentInstance['confirmDelete'](recurring[0]);
    await fixture.whenStable();
    expect(element.querySelector('dialog')?.textContent).toContain(
      'Os gastos já lançados continuam.',
    );
    element.querySelector<HTMLButtonElement>('dialog .danger')!.click();

    expect(remove).toHaveBeenCalledWith('internet');
  });
});
