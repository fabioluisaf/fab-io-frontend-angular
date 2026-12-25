import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { InvoiceCards } from '../invoices/invoice-cards';
import { PlanningAttention } from '../planning/planning-attention';
import { expensesSections } from './expenses-sections';

describe('expensesSections', () => {
  const cards = signal([
    { id: 'cometa', name: 'Cartão Cometa' },
    { id: 'girassol', name: 'Cartão Girassol' },
  ]);
  const cardId = signal<string | null>('cometa');

  beforeEach(() => {
    cardId.set('cometa');
    TestBed.configureTestingModule({
      providers: [
        { provide: PlanningAttention, useValue: { total: signal(3) } },
        { provide: InvoiceCards, useValue: { selection: { cards, cardId } } },
      ],
    });
  });

  function sections() {
    return TestBed.runInInjectionContext(expensesSections);
  }

  it('should list the sections with the settings and the way home at the foot', () => {
    const list = sections()();

    expect(list.map(({ label, path, bottom }) => [label, path, bottom ?? false])).toEqual([
      ['Calendário', '/gastos/calendario', false],
      ['Totais', '/gastos/totais', false],
      ['Recorrentes', '/gastos/planejamento', false],
      ['Faturas', '/gastos/faturas', false],
      ['Configurações', '/gastos/configuracoes', true],
      ['Voltar ao Fab.io', '/', true],
    ]);
    expect(list[0].count).toBe(3);
    expect(list[5].exact).toBe(true);
  });

  it('should offer the cards under the invoices and choose one', () => {
    const list = sections();
    const [, girassol] = list()[3].subsections!;

    expect(list()[3].subsections!.map(({ label, selected }) => [label, selected])).toEqual([
      ['Cartão Cometa', true],
      ['Cartão Girassol', false],
    ]);

    girassol.choose!();

    expect(cardId()).toBe('girassol');
    expect(list()[3].subsections![1].selected).toBe(true);
  });

  it('should open each settings screen as a page', () => {
    const settings = sections()()[4].subsections!;

    expect(settings.map(({ label }) => label)).toContain('Métodos de pagamento');
    expect(settings.find(({ id }) => id === 'methods')?.path).toBe(
      '/gastos/configuracoes/metodos-pagamento',
    );
  });
});
