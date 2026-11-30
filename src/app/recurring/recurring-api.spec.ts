import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RecurringApi } from './recurring-api';
import { buildRecurring } from './testing/recurring-builder';

describe('RecurringApi', () => {
  let api: RecurringApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(RecurringApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should map the recurring expenses to the domain model', () => {
    const result = vi.fn();
    api.list().subscribe(result);

    http.expectOne('/api/recorrentes').flush({
      dados: [
        {
          id: 'internet',
          nome: 'Internet',
          valor: 99.9,
          valorEstimado: false,
          categoria: 'Casa',
          metodoPagamentoId: 'pix',
          metodoPagamento: {
            tipo: 'PIX',
            instituicaoFinanceira: { id: 'nu', nome: 'Nubank', possuiIcone: false, cor: null },
          },
          descricao: null,
          frequencia: 'MENSAL',
          intervalo: 1,
          diasSemana: [],
          inicio: '05/11/2026',
          fim: null,
          lancamentoAutomatico: true,
          proximaData: '05/12/2026',
          pendentes: 0,
          aumento: { valorAnterior: 89.9, valorAtual: 99.9, data: '05/11/2026' },
          grupoPlanejamento: null,
        },
      ],
    });

    expect(result).toHaveBeenCalledWith([
      buildRecurring({ increase: { previous: 89.9, current: 99.9, date: '2026-11-05' } }),
    ]);
  });

  it('should send the recurring expenses that replace a group', () => {
    api
      .createFromGroup([buildRecurring({ weekdays: ['QUARTA'], group: 'Casa' })], 'grupo')
      .subscribe();

    const request = http.expectOne('/api/recorrentes/lote');
    expect(request.request.body).toEqual({
      recorrentes: [
        {
          nome: 'Internet',
          valor: 99.9,
          valorEstimado: false,
          categoria: 'Casa',
          metodoPagamentoId: 'pix',
          descricao: null,
          frequencia: 'MENSAL',
          intervalo: 1,
          diasSemana: ['QUARTA'],
          inicio: '2026-11-05',
          fim: null,
          lancamentoAutomatico: true,
          grupoPlanejamento: 'Casa',
        },
      ],
      grupoParaExcluirId: 'grupo',
    });
    request.flush({ dados: [] });
  });

  it('should resolve each date through its own address', () => {
    api.launch('luz', '2026-12-10', 175.4, '2026-12-11').subscribe();
    api.link('luz', '2026-12-10', 'gasto').subscribe();
    api.skip('luz', '2026-12-10').subscribe();
    api.undoSkip('luz', '2026-12-10').subscribe();

    expect(
      http
        .match(() => true)
        .map(({ request: { method, url, body } }) => [
          method,
          url.replace('/api/recorrentes/luz/ocorrencias/2026-12-10', ''),
          body,
        ]),
    ).toEqual([
      ['POST', '/lancamento', { valor: 175.4, data: '2026-12-11' }],
      ['PUT', '/vinculo', { gastoId: 'gasto' }],
      ['PUT', '/pulo', null],
      ['DELETE', '/pulo', null],
    ]);
  });
});
