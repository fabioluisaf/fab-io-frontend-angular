import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FuelingApi } from './fueling-api';
import { buildCar, buildFill } from './testing/fueling-builder';

const CAR_DTO = { id: 'celta', nome: 'Celta', capacidadeTanque: 54, alcoolInicial: 0.4819 };
const CAR_BODY = { nome: 'Celta', capacidadeTanque: 54, alcoolInicial: 0.4819 };

const FILL_BODY = {
  data: '2026-12-07',
  kmTotal: 222186,
  precoGasolina: 6.25,
  litrosGasolina: 24.391,
  precoAlcool: 4.14,
  litrosAlcool: 10,
};

const FILL_DTO = {
  id: 'a1',
  ...FILL_BODY,
  litros: 34.391,
  totalPago: 193.84,
  custoPorLitro: 5.64,
  kmDesdeUltimo: 331,
  intervaloDias: 12,
  consumoKmPorLitro: 9.625,
  consumoLitrosPorKm: 0.1039,
  custoPorKm: 0.59,
  alcoolNoTanque: 28.138,
  fracaoAlcool: 0.5211,
  contaAlcool: {
    capacidadeTanque: 54,
    fracaoAnterior: 0.5269,
    sobraNoTanque: 19.609,
    alcoolDaSobra: 10.333,
    alcoolAbastecido: 10,
    misturaGasolina: 0.32,
    alcoolDaGasolina: 7.805,
  },
};

describe('FuelingApi', () => {
  let api: FuelingApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(FuelingApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should list the cars with the version of the server', () => {
    const loaded = vi.fn();

    api.cars().subscribe(loaded);
    http.expectOne('/api/abastecimentos/carros').flush({ dados: [CAR_DTO], versao: '1.0.0' });

    expect(loaded).toHaveBeenCalledWith({ cars: [buildCar()], apiVersion: '1.0.0' });
  });

  it('should create, change and delete a car', () => {
    const saved = vi.fn();
    const { id: _id, ...changes } = buildCar();

    api.createCar(changes).subscribe(saved);
    const creation = http.expectOne('/api/abastecimentos/carros');
    creation.flush({ dados: CAR_DTO });

    api.updateCar('celta', changes).subscribe(saved);
    const update = http.expectOne('/api/abastecimentos/carros/celta');
    update.flush({ dados: CAR_DTO });

    api.deleteCar('celta').subscribe();
    const removal = http.expectOne('/api/abastecimentos/carros/celta');
    removal.flush(null);

    expect([creation, update, removal].map(({ request }) => request.method)).toEqual([
      'POST',
      'PUT',
      'DELETE',
    ]);
    expect(creation.request.body).toEqual(CAR_BODY);
    expect(update.request.body).toEqual(CAR_BODY);
    expect(saved.mock.calls).toEqual([[buildCar()], [buildCar()]]);
  });

  it('should list the fills of a car with what the server calculated', () => {
    const loaded = vi.fn();

    api.fills('celta').subscribe(loaded);
    http.expectOne('/api/abastecimentos/carros/celta/abastecimentos').flush({
      dados: [FILL_DTO, { ...FILL_DTO, id: 'a0', kmDesdeUltimo: null, consumoKmPorLitro: null }],
    });

    expect(loaded).toHaveBeenCalledWith([
      buildFill(),
      buildFill({ id: 'a0', distance: null, kmPerLiter: null }),
    ]);
  });

  it('should create, change and delete a fill', () => {
    const saved = vi.fn();
    const { date, odometer, gasolinePrice, gasolineLiters, ethanolPrice, ethanolLiters } =
      buildFill();
    const changes = { date, odometer, gasolinePrice, gasolineLiters, ethanolPrice, ethanolLiters };

    api.createFill('celta', changes).subscribe(saved);
    const creation = http.expectOne('/api/abastecimentos/carros/celta/abastecimentos');
    creation.flush({ dados: FILL_DTO });

    api.updateFill('celta', 'a1', changes).subscribe(saved);
    const update = http.expectOne('/api/abastecimentos/carros/celta/abastecimentos/a1');
    update.flush({ dados: FILL_DTO });

    api.deleteFill('celta', 'a1').subscribe();
    const removal = http.expectOne('/api/abastecimentos/carros/celta/abastecimentos/a1');
    removal.flush(null);

    expect([creation, update, removal].map(({ request }) => request.method)).toEqual([
      'POST',
      'PUT',
      'DELETE',
    ]);
    expect(creation.request.body).toEqual(FILL_BODY);
    expect(update.request.body).toEqual(FILL_BODY);
    expect(saved.mock.calls).toEqual([[buildFill()], [buildFill()]]);
  });
});
