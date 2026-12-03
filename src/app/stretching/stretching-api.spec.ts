import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StretchingApi } from './stretching-api';

const POMBO_DTO = {
  codigo: 'pombo',
  area: 'GLUTEOS',
  nome: 'Pombo',
  descricao: 'Desça o quadril.',
  medida: 'TEMPO',
  lados: 'UNILATERAL',
  meta: 30,
  personalizado: false,
  imagem: true,
};

const POMBO = {
  code: 'pombo',
  area: 'GLUTEOS',
  name: 'Pombo',
  description: 'Desça o quadril.',
  measure: 'time',
  sides: 'each',
  target: 30,
  customized: false,
  imageUrl: '/api/alongamentos/catalogo/pombo/imagem',
};

describe('StretchingApi', () => {
  let api: StretchingApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(StretchingApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should map the catalog, with an image link only when there is one', () => {
    const result = vi.fn();
    api.catalog().subscribe(result);

    http.expectOne('/api/alongamentos/catalogo').flush({
      dados: [
        POMBO_DTO,
        {
          ...POMBO_DTO,
          codigo: 'circulos',
          medida: 'REPETICOES',
          lados: 'COMPLETO',
          imagem: false,
        },
      ],
    });

    expect(result).toHaveBeenCalledWith([
      POMBO,
      { ...POMBO, code: 'circulos', measure: 'reps', sides: 'both', imageUrl: null },
    ]);
  });

  it('should send only the edited details when customizing and restore the original', () => {
    api
      .customize('pombo', {
        name: 'Pombo',
        description: 'Do meu jeito',
        measure: 'reps',
        sides: 'both',
        target: 12,
      })
      .subscribe();
    const customized = http.expectOne('/api/alongamentos/catalogo/pombo');
    expect(customized.request.method).toBe('PUT');
    expect(customized.request.body).toEqual({
      nome: 'Pombo',
      descricao: 'Do meu jeito',
      medida: 'REPETICOES',
      lados: 'COMPLETO',
      meta: 12,
    });
    customized.flush({ dados: POMBO_DTO });

    api.restore('pombo').subscribe();
    const restored = http.expectOne('/api/alongamentos/catalogo/pombo/personalizacao');
    expect(restored.request.method).toBe('DELETE');
    restored.flush({ dados: POMBO_DTO });
  });

  it('should map routines and send their items with the routine target', () => {
    const result = vi.fn();
    api.routines().subscribe(result);
    http.expectOne('/api/alongamentos/rotinas').flush({
      dados: [
        {
          id: 'r',
          nome: 'Noite',
          segundos: 90,
          etapas: [{ alongamento: POMBO_DTO, medida: 'TEMPO', meta: 45, metaPersonalizada: true }],
        },
      ],
    });
    expect(result).toHaveBeenCalledWith([
      {
        id: 'r',
        name: 'Noite',
        seconds: 90,
        steps: [{ stretch: POMBO, measure: 'time', target: 45, customTarget: true }],
      },
    ]);

    api
      .updateRoutine('r', {
        name: 'Noite',
        items: [
          { code: 'pombo', goal: null },
          { code: 'pombo', goal: { measure: 'reps', target: 8 } },
        ],
      })
      .subscribe();
    const updated = http.expectOne('/api/alongamentos/rotinas/r');
    expect(updated.request.method).toBe('PUT');
    expect(updated.request.body).toEqual({
      nome: 'Noite',
      itens: [
        { alongamento: 'pombo', meta: null, medida: null },
        { alongamento: 'pombo', meta: 8, medida: 'REPETICOES' },
      ],
    });
    updated.flush({ dados: { id: 'r', nome: 'Noite', segundos: 60, etapas: [] } });

    api.deleteRoutine('r').subscribe();
    const deleted = http.expectOne('/api/alongamentos/rotinas/r');
    expect(deleted.request.method).toBe('DELETE');
    deleted.flush(null);
  });
});
