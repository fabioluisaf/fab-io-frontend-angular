import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EditRequests } from '../../core/edit-requests';
import { provideAppLocale } from '../../core/locale';
import { ExpensesApi } from '../../expenses/expenses-api';
import { buildExpense } from '../../expenses/testing/expense-builder';
import { RecurringApi } from '../../recurring/recurring-api';
import { Recurring } from '../../recurring/recurring';
import { buildRecurring } from '../../recurring/testing/recurring-builder';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { PlannedPanel } from './planned-panel';

describe('PlannedPanel', () => {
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
      description: 'Fibra',
      group: 'Casa',
      increase: { previous: 90, current: 100, date: '2026-11-05' },
    }),
    buildRecurring({
      id: 'luz',
      name: 'Luz',
      amount: 180,
      estimated: true,
      pending: 1,
    }),
    buildRecurring({ id: 'seguro', name: 'Seguro', amount: 1200, frequency: 'ANUAL' }),
  ];
  const skates = buildExpense({
    id: 'patins',
    name: 'Roller Jam',
    amount: 60,
    date: '2999-12-05',
    description: 'Entrada',
    realized: false,
  });
  const undated = buildExpense({
    id: 'senha',
    name: '1Password',
    amount: 250,
    date: null,
    invoiceDueDate: '2999-12-20',
    realized: false,
  });
  const remove = vi.fn(() => of(undefined));
  const realize = vi.fn(() => of(undefined));

  beforeEach(() => {
    restoreDialogs = stubDialogs();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        {
          provide: ExpensesApi,
          useValue: { listPlanned: () => of([undated, skates]), realize },
        },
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
    const fixture = TestBed.createComponent(PlannedPanel);
    await fixture.whenStable();
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const text = (selector: string) =>
      [...element.querySelectorAll(selector)].map((item) =>
        item.textContent?.replace(/\s+/g, ' ').trim(),
      );
    return { fixture, element, text };
  }

  it('should list only the recurring ones, without choosing a view', async () => {
    const { element, text } = await render();

    expect(text('.costs dd')).toEqual(['~R$ 180,00', 'R$ 380,00']);
    expect(text('.group-title')).toEqual(['Sugestões pelo histórico 1']);
    expect(element.querySelector('app-segmented-selector')).toBeNull();
    expect(element.querySelector('app-planned-list')).toBeNull();
    expect(element.textContent).not.toContain('Roller Jam');
  });

  it('should realize a planned expense after confirmation', async () => {
    const { fixture, element } = await render();

    fixture.componentInstance['confirmations'].realize(skates);
    await fixture.whenStable();
    expect(element.querySelector('dialog')?.textContent).toContain('"Roller Jam"');
    element.querySelector<HTMLButtonElement>('dialog .success')!.click();

    expect(realize).toHaveBeenCalledWith(skates, expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  });

  it('should keep the late planned expenses out of the recurring ones that need attention', async () => {
    vi.spyOn(TestBed.inject(ExpensesApi), 'listPlanned').mockReturnValue(
      of([{ ...skates, date: '2020-11-12' }, undated]),
    );
    const panel = await render();

    expect(panel.text('.section.attention .section-summary')).toEqual([
      'Precisa de você 1 ~R$ 180,00',
    ]);
    const attention = panel.element.querySelector<HTMLDetailsElement>('.section.attention')!;
    attention.open = true;
    attention.dispatchEvent(new Event('toggle'));
    await panel.fixture.whenStable();
    expect(panel.element.querySelector('.section.attention app-expense-card')).toBeNull();
    expect(
      panel.element.querySelectorAll('.section.attention app-pending-occurrence-card'),
    ).toHaveLength(1);
  });

  describe('when filtering the recurring ones', () => {
    const finished = buildRecurring({
      id: 'curso',
      name: 'Curso',
      amount: 500,
      estimated: true,
      group: 'Casa',
      nextDate: null,
    });

    async function renderWith(items: Recurring[]) {
      vi.spyOn(TestBed.inject(RecurringApi), 'list').mockReturnValue(of(items));
      const panel = await render();
      const chips = () => [
        ...panel.element.querySelectorAll<HTMLButtonElement>(
          '[aria-label="Filtrar recorrentes"] .chip',
        ),
      ];
      const toggle = async (index: number) => {
        chips()[index].click();
        await panel.fixture.whenStable();
      };
      const pressed = () => chips().map((chip) => chip.getAttribute('aria-pressed'));
      const groups = () => panel.text('.section:not(.attention) .section-summary');
      return { ...panel, toggle, pressed, groups };
    }

    it('should start with only the active ones and combine both', async () => {
      const { text, toggle, pressed, groups } = await renderWith([...recurring, finished]);
      expect(text('[aria-label="Filtrar recorrentes"] .chip')).toEqual([
        'Ativos (3)',
        'Finalizados (1)',
      ]);
      expect(pressed()).toEqual(['true', 'false']);
      expect(groups()).toEqual(['Casa 1 R$ 100,00/mês', 'Sem grupo 2 ~R$ 280,00/mês']);

      await toggle(1);
      expect(pressed()).toEqual(['true', 'true']);
      expect(groups()).toEqual(['Casa 2 R$ 100,00/mês', 'Sem grupo 2 ~R$ 280,00/mês']);

      await toggle(0);
      expect(pressed()).toEqual(['false', 'true']);
      expect(groups()).toEqual(['Casa 1']);

      await toggle(1);
      expect(pressed()).toEqual(['false', 'true']);
    });

    it('should keep showing what needs the user, even from a finished one', async () => {
      const { text, groups } = await renderWith([{ ...recurring[1], nextDate: null }]);

      expect(text('.section.attention .section-summary')).toEqual(['Precisa de você 1 ~R$ 180,00']);
      expect(groups()).toEqual([]);
      expect(text('.status')).toContain('Nenhum recorrente ativo.');
    });

    it('should say when there is no finished one and start over with the active ones', async () => {
      const { text, toggle } = await renderWith(recurring);
      await toggle(1);
      await toggle(0);
      expect(text('.status')).toContain('Nenhum recorrente finalizado.');

      expect((await renderWith(recurring)).pressed()).toEqual(['true', 'false']);
    });

    it('should keep the filter when all the recurring ones are finished', async () => {
      vi.spyOn(TestBed.inject(ExpensesApi), 'listPlanned').mockReturnValue(of([]));
      vi.spyOn(TestBed.inject(RecurringApi), 'listPending').mockReturnValue(of([]));
      const { element, toggle, groups } = await renderWith([finished]);

      expect(element.querySelector('[aria-label="Filtrar recorrentes"]')).not.toBeNull();
      expect(element.textContent).toContain('Nenhum recorrente ativo.');
      await toggle(1);
      await toggle(0);
      expect(groups()).toEqual(['Casa 1']);
    });
  });

  it('should group the recurring ones by name with their totals', async () => {
    const panel = await render();
    const { text } = panel;

    expect(panel.element.querySelectorAll('.section[open], .section .list')).toHaveLength(0);
    const toggled = [...panel.element.querySelectorAll<HTMLDetailsElement>('.section')].map(
      (section) => {
        const event = new Promise((resolve) =>
          section.addEventListener('toggle', resolve, { once: true }),
        );
        section.open = true;
        return event;
      },
    );
    await Promise.all(toggled);
    await panel.fixture.whenStable();
    expect(text('app-pending-occurrence-card .tag')).toContain('10/11/2020');
    expect(text('.section-summary')).toEqual([
      'Precisa de você 1 ~R$ 180,00',
      'Casa 1 R$ 100,00/mês',
      'Sem grupo 2 ~R$ 280,00/mês',
    ]);
    expect(text('app-recurring-card .description')).toEqual(['Fibra']);
    expect(panel.element.querySelector('app-expense-card')).toBeNull();
    expect(text('.increase')).toEqual(['Subiu de R$ 90,00 para R$ 100,00 em 05/11/2026']);
  });

  it('should add a suggestion through the form and remember the dismissed ones', async () => {
    const { fixture, element } = await render();
    const [add, dismiss] = element.querySelectorAll<HTMLButtonElement>('.suggestion .chip');

    add.click();
    expect(TestBed.inject(EditRequests).request()).toEqual({
      kind: 'new-recurring',
      suggestion,
      date: null,
      onlyRecurring: true,
      month: null,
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
