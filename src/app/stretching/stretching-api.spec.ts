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
  fotoVersao: null,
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
  customPhoto: false,
  imageUrl: '/api/alongamentos/catalogo/pombo/imagem',
};

const ROUTINE_WITHOUT_COVER = {
  id: 'r',
  nome: 'Noite',
  icone: null,
  capaVersao: null,
  segundos: 60,
  etapas: [],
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

  it('should point to the personal photo with its version and send or remove it', () => {
    const sent = vi.fn();
    const photo = new Blob(['x'], { type: 'image/jpeg' });
    api.setStretchPhoto('pombo', photo).subscribe(sent);

    const upload = http.expectOne('/api/alongamentos/catalogo/pombo/foto');
    expect(upload.request.method).toBe('PUT');
    expect((upload.request.body as FormData).get('arquivo')).toBeInstanceOf(Blob);
    upload.flush({ dados: { ...POMBO_DTO, personalizado: true, fotoVersao: 42 } });

    expect(sent).toHaveBeenCalledWith({
      ...POMBO,
      customized: true,
      customPhoto: true,
      imageUrl: '/api/alongamentos/catalogo/pombo/imagem?v=42',
    });

    const removed = vi.fn();
    api.removeStretchPhoto('pombo').subscribe(removed);
    const removal = http.expectOne('/api/alongamentos/catalogo/pombo/foto');
    expect(removal.request.method).toBe('DELETE');
    removal.flush({ dados: POMBO_DTO });

    expect(removed).toHaveBeenCalledWith(POMBO);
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
          icone: null,
          capaVersao: 7,
          segundos: 90,
          etapas: [
            {
              alongamento: POMBO_DTO,
              medida: 'TEMPO',
              lados: 'COMPLETO',
              meta: 45,
              metaPersonalizada: true,
            },
          ],
        },
      ],
    });
    expect(result).toHaveBeenCalledWith([
      {
        id: 'r',
        name: 'Noite',
        icon: null,
        coverUrl: '/api/alongamentos/rotinas/r/capa?v=7',
        seconds: 90,
        steps: [{ stretch: POMBO, measure: 'time', sides: 'both', target: 45, customTarget: true }],
      },
    ]);

    api
      .updateRoutine('r', {
        name: 'Noite',
        items: [
          { code: 'pombo', goal: null },
          { code: 'pombo', goal: { measure: 'reps', sides: 'each', target: 8 } },
        ],
      })
      .subscribe();
    const updated = http.expectOne('/api/alongamentos/rotinas/r');
    expect(updated.request.method).toBe('PUT');
    expect(updated.request.body).toEqual({
      nome: 'Noite',
      itens: [
        { alongamento: 'pombo', meta: null, medida: null, lados: null },
        { alongamento: 'pombo', meta: 8, medida: 'REPETICOES', lados: 'UNILATERAL' },
      ],
    });
    updated.flush({ dados: ROUTINE_WITHOUT_COVER });

    api.deleteRoutine('r').subscribe();
    const deleted = http.expectOne('/api/alongamentos/rotinas/r');
    expect(deleted.request.method).toBe('DELETE');
    deleted.flush(null);
  });

  it('should change the routine cover with a photo, an icon or nothing', () => {
    const photo = new Blob(['jpeg'], { type: 'image/jpeg' });

    api.setCoverPhoto('r', photo).subscribe();
    const uploaded = http.expectOne('/api/alongamentos/rotinas/r/capa');
    expect(uploaded.request.method).toBe('PUT');
    expect((uploaded.request.body as FormData).get('arquivo')).toBeInstanceOf(Blob);
    uploaded.flush({ dados: ROUTINE_WITHOUT_COVER });

    const result = vi.fn();
    api.setCoverIcon('r', 'noite').subscribe(result);
    const icon = http.expectOne('/api/alongamentos/rotinas/r/icone');
    expect(icon.request.method).toBe('PUT');
    expect(icon.request.body).toEqual({ icone: 'noite' });
    icon.flush({ dados: { ...ROUTINE_WITHOUT_COVER, icone: 'noite' } });
    expect(result).toHaveBeenCalledWith(expect.objectContaining({ icon: 'noite', coverUrl: null }));

    api.removeCover('r').subscribe();
    const removed = http.expectOne('/api/alongamentos/rotinas/r/capa');
    expect(removed.request.method).toBe('DELETE');
    removed.flush({ dados: ROUTINE_WITHOUT_COVER });
  });
});
