import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { InvoicesApi } from '../../invoices/invoices-api';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { RecurringApi } from '../../recurring/recurring-api';
import { provideAppLocale } from '../../core/locale';
import { ExpenseList } from '../expense-list/expense-list';
import { ExpenseFilters } from '../expense-filters';
import { ExpensesApi } from '../expenses-api';
import { buildMonthTotals } from '../testing/month-totals-builder';
import { currentPeriodKey } from '../timeline';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { EditRequests } from '../../core/edit-requests';
import { ExpensesPage } from './expenses-page';

describe('ExpensesPage', () => {
  let getMonthTotals: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<ExpensesPage>;
  let element: HTMLElement;
  let mediaListeners: ((event: MediaQueryListEvent) => void)[];
  let restoreDialogs: () => void;

  beforeEach(async () => {
    mediaListeners = [];
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) =>
        mediaListeners.push(listener),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe(): void {}
        disconnect(): void {}
      },
    );
    Element.prototype.scrollTo = vi.fn();
    restoreDialogs = stubDialogs();
    getMonthTotals = vi.fn(() => of(buildMonthTotals()));
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        provideRouter([]),
        {
          provide: ExpensesApi,
          useValue: {
            getMonthTotals,
            getFilteredTotals: () => of({ realized: 12, planned: 30 }),
            list: () => of({ items: [], hasNext: false }),
            listPeriods: () => of([]),
            listByInvoice: () => of({ realized: [], planned: [] }),
          },
        },
        {
          provide: PaymentMethodsApi,
          useValue: {
            list: () =>
              of([
                {
                  id: 'nu',
                  name: 'Nubank',
                  paymentType: 'CREDITO',
                  institution: { id: 'nu', name: 'Nubank', iconUrl: null, color: null },
                  closingDay: 14,
                  dueDay: 20,
                },
              ]),
          },
        },
        { provide: InvoicesApi, useValue: { list: () => of([]) } },
        { provide: RecurringApi, useValue: { list: () => of([]), listPending: () => of([]) } },
      ],
    });
    fixture = TestBed.createComponent(ExpensesPage);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    restoreDialogs();
  });

  it('should keep working when the months with expenses cannot be loaded', async () => {
    fixture.destroy();
    vi.spyOn(TestBed.inject(ExpensesApi), 'listPeriods').mockReturnValue(
      throwError(() => new Error()),
    );

    const page = TestBed.createComponent(ExpensesPage);
    await page.whenStable();

    expect(page.nativeElement.querySelector('.mini-player-label')?.textContent).toContain(
      'Total de',
    );
    expect(page.nativeElement.querySelectorAll('aside app-month-strip .month')).toHaveLength(1);
  });

  function sheet(): HTMLDialogElement {
    return element.querySelector(':scope > app-bottom-sheet dialog')!;
  }

  it('should load the totals of the current month until the list reports the month at the top', async () => {
    expect(getMonthTotals).toHaveBeenCalledWith(currentPeriodKey());

    fixture.debugElement
      .query(By.directive(ExpenseList))
      .componentInstance.activePeriod.set('2026-03');
    await fixture.whenStable();

    expect(getMonthTotals).toHaveBeenLastCalledWith('2026-03');
    expect(element.querySelector('.mini-player-label')?.textContent).toBe('Total de mar de 2026');
    expect(element.querySelector('aside app-month-totals .title')?.textContent).toBe(
      'Totais de mar de 2026',
    );
  });

  it('should keep the totals of the last month while the list shows the planned expenses without a date', async () => {
    const list = fixture.debugElement.query(By.directive(ExpenseList))
      .componentInstance as ExpenseList;

    list.activePeriod.set('2026-12');
    await fixture.whenStable();
    list.activePeriod.set('sem-data');
    await fixture.whenStable();

    expect(getMonthTotals).toHaveBeenLastCalledWith('2026-12');
    expect(element.querySelector('.mini-player-label')?.textContent).toBe('Total de dez de 2026');
  });

  it('should show the name search with the new expense button below it', () => {
    expect(element.querySelector('h1')?.textContent).toBe('Gastos');
    const header = element.querySelector('.list-header')!;
    expect([...header.children].map((child) => child.localName)).toEqual(['div', 'button']);
    expect(header.querySelector('.search-row app-expense-name-search input')).not.toBeNull();
    expect(header.querySelector('.search-row .filter-button')?.getAttribute('aria-label')).toBe(
      'Filtros',
    );

    const create = header.querySelector<HTMLButtonElement>('.create')!;
    expect(create.textContent?.trim()).toBe('Novo gasto');
    expect(create.disabled).toBe(false);

    create.click();
    expect(TestBed.inject(EditRequests).request()).toEqual({ kind: 'new-expense', date: null });
  });

  it('should keep the filters when the page is opened again', async () => {
    const casa = { kind: 'category' as const, id: 'Casa', label: 'Casa' };
    TestBed.inject(ExpenseFilters).toggle(casa);
    fixture.destroy();

    const reopened = TestBed.createComponent(ExpensesPage);
    await reopened.whenStable();

    const list = reopened.debugElement.query(By.directive(ExpenseList))
      .componentInstance as ExpenseList;
    expect(list.filters()).toEqual([casa]);
    expect(
      reopened.nativeElement.querySelector('.list-header app-expense-filter-bar'),
    ).not.toBeNull();
    expect(
      [...reopened.nativeElement.querySelector('.list-header').children].map(
        (child: Element) => child.localName,
      ),
    ).toEqual(['div', 'app-expense-filter-bar', 'button']);
    expect(reopened.nativeElement.querySelector('.filter-button')?.getAttribute('aria-label')).toBe(
      'Filtros, 1 ativos',
    );
  });

  it('should show the realized total in the mini player and open the totals sheet hiding the control bar', async () => {
    const controlBar = TestBed.inject(ControlBarState);
    const miniPlayer = element.querySelector<HTMLButtonElement>('.mini-player')!;
    expect(miniPlayer.textContent?.replace(/\s+/g, ' ')).toContain('R$ 150,00');

    miniPlayer.click();
    await fixture.whenStable();

    expect(sheet().open).toBe(true);
    expect(miniPlayer.getAttribute('aria-expanded')).toBe('true');
    expect(controlBar.hidden()).toBe(true);

    sheet().close();
    await fixture.whenStable();

    expect(sheet().open).toBe(false);
    expect(controlBar.hidden()).toBe(false);
  });

  it('should keep the open invoice next to the totals and show its details', async () => {
    const shortcut = element.querySelector<HTMLButtonElement>('.mini-players .invoice')!;
    expect(shortcut.textContent?.replace(/\s+/g, ' ')).toMatch(
      /Fatura fecha em \d+ dias? R\$ 0,00/,
    );

    shortcut.click();
    await fixture.whenStable();

    expect(sheet().open).toBe(true);
    expect(sheet().querySelector('.sheet-title')?.textContent).toBe('Fatura aberta');
    expect(sheet().querySelector('app-open-invoice-card .recent')).not.toBeNull();
    expect(shortcut.getAttribute('aria-expanded')).toBe('true');
    expect(element.querySelector('.mini-player')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('should close the sheet when the screen becomes wide enough for the side panel', async () => {
    element.querySelector<HTMLButtonElement>('.mini-player')!.click();
    await fixture.whenStable();

    mediaListeners.forEach((listener) => listener({ matches: true } as MediaQueryListEvent));
    await fixture.whenStable();

    expect(sheet().open).toBe(false);
    expect(TestBed.inject(ControlBarState).hidden()).toBe(false);
  });

  it('should gather the invoices, filtered and selected totals in the side panel on wide screens', async () => {
    expect(element.querySelector('app-totals-breakdown')).toBeNull();

    mediaListeners.forEach((listener) => listener({ matches: true } as MediaQueryListEvent));
    TestBed.inject(ExpenseFilters).setName('mercado');
    await fixture.whenStable();

    const breakdown = element.querySelector('.side-panel app-month-totals app-totals-breakdown')!;
    expect(element.querySelectorAll('app-totals-breakdown')).toHaveLength(1);
    expect(breakdown.querySelector('.invoices')).not.toBeNull();
    expect(breakdown.querySelector('.filtered')?.textContent).toMatch(/R\$\s12,00/);
    expect(element.querySelector('app-filtered-total')).toBeNull();

    breakdown.querySelector<HTMLButtonElement>('.filtered .clear')!.click();
    await fixture.whenStable();
    expect(TestBed.inject(ExpenseFilters).active()).toEqual([]);
  });

  it('should filter the list from the totals without reloading the totals', async () => {
    const list = fixture.debugElement.query(By.directive(ExpenseList))
      .componentInstance as ExpenseList;
    const totalsRequests = getMonthTotals.mock.calls.length;
    const casa = () =>
      [...element.querySelectorAll<HTMLButtonElement>('aside .row-button')].find((button) =>
        button.textContent?.includes('Casa'),
      )!;

    casa().click();
    await fixture.whenStable();

    expect(list.filters()).toEqual([{ kind: 'category', id: 'Casa', label: 'Casa' }]);
    expect(element.querySelector('app-expense-filter-bar .chip-label')?.textContent).toBe('Casa');
    expect(casa().getAttribute('aria-pressed')).toBe('true');

    casa().click();
    await fixture.whenStable();

    expect(list.filters()).toEqual([]);
    expect(element.querySelector('app-expense-filter-bar')).toBeNull();
    expect(getMonthTotals).toHaveBeenCalledTimes(totalsRequests);
  });

  it('should jump the list to the month picked above the totals', async () => {
    const list = fixture.debugElement.query(By.directive(ExpenseList))
      .componentInstance as ExpenseList;
    const jumpTo = vi.spyOn(list, 'jumpTo');
    const current = element.querySelector<HTMLButtonElement>(
      'aside app-month-strip .month[aria-pressed="true"]',
    );

    current!.click();

    expect(jumpTo).toHaveBeenCalledWith(currentPeriodKey());
  });

  it('should show the control bar again when leaving the page', async () => {
    element.querySelector<HTMLButtonElement>('.mini-player')!.click();
    await fixture.whenStable();

    fixture.destroy();

    expect(TestBed.inject(ControlBarState).hidden()).toBe(false);
  });

  it('should show the filtered totals while searching by name and keep the search after clearing', async () => {
    const input = element.querySelector<HTMLInputElement>(
      '.list-header app-expense-name-search input',
    )!;
    TestBed.inject(ExpenseFilters).setName('mercado');
    await fixture.whenStable();
    expect(element.querySelector('.mini-player-label')?.textContent?.trim()).toMatch(
      /^Filtrados em/,
    );
    expect(element.querySelector('.mini-player-amount')?.textContent).toMatch(/R\$\s12,00/);
    expect(element.querySelector('aside app-filtered-total')?.textContent).toMatch(
      /R\$\s12,00 de R\$\s30,00 planejados/,
    );

    expect(input.value).toBe('mercado');

    element.querySelector<HTMLButtonElement>('button[aria-label="Limpar busca"]')!.click();
    await fixture.whenStable();
    expect(TestBed.inject(ExpenseFilters).active()).toEqual([]);
    expect(input.value).toBe('');
    expect(input.isConnected).toBe(true);
    expect(element.querySelector('app-filtered-total')).toBeNull();
  });
});
