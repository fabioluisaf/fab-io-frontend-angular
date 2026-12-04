import {
  toPendingDate,
  toRecurringBody,
  toResolvedOccurrence,
  toSuggestion,
} from './recurring-dto';

describe('recurring dto', () => {
  it('should map a pending date', () => {
    expect(
      toPendingDate({ recorrenteId: 'internet', data: '05/12/2026', lancamentoAutomatico: true }),
    ).toEqual({ recurringId: 'internet', date: '2026-12-05', automatic: true });
  });

  it('should map a suggestion', () => {
    expect(
      toSuggestion({
        nome: 'Netflix',
        valor: 39.9,
        valorEstimado: false,
        categoria: 'Lazer',
        metodoPagamentoId: 'credito',
        frequencia: 'MENSAL',
        proximaData: '10/12/2026',
        vezes: 4,
      }),
    ).toEqual({
      name: 'Netflix',
      amount: 39.9,
      estimated: false,
      category: 'Lazer',
      paymentMethodId: 'credito',
      frequency: 'MENSAL',
      nextDate: '2026-12-10',
      times: 4,
    });
  });

  it('should map a resolved occurrence, launched or skipped', () => {
    expect(
      toResolvedOccurrence({ data: '05/11/2026', gastoId: 'g1', valor: 99.9, automatica: true }),
    ).toEqual({ date: '2026-11-05', expenseId: 'g1', amount: 99.9, automatic: true });
    expect(
      toResolvedOccurrence({ data: '05/10/2026', gastoId: null, valor: null, automatica: false }),
    ).toEqual({ date: '2026-10-05', expenseId: null, amount: null, automatic: false });
  });

  it('should send a recurring expense with the API field names', () => {
    expect(
      toRecurringBody({
        name: 'Internet',
        amount: 99.9,
        estimated: true,
        category: 'Casa',
        paymentMethodId: 'pix',
        description: null,
        frequency: 'SEMANAL',
        interval: 2,
        weekdays: ['SEGUNDA'],
        start: '2026-12-01',
        end: null,
        automatic: false,
        group: 'Casa',
      }),
    ).toEqual({
      nome: 'Internet',
      valor: 99.9,
      valorEstimado: true,
      categoria: 'Casa',
      metodoPagamentoId: 'pix',
      descricao: null,
      frequencia: 'SEMANAL',
      intervalo: 2,
      diasSemana: ['SEGUNDA'],
      inicio: '2026-12-01',
      fim: null,
      lancamentoAutomatico: false,
      grupoPlanejamento: 'Casa',
    });
  });
});
