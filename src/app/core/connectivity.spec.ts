import { TestBed } from '@angular/core/testing';
import { Connectivity } from './connectivity';

describe('Connectivity', () => {
  let connectivity: Connectivity;

  beforeEach(() => {
    localStorage.clear();
    connectivity = TestBed.inject(Connectivity);
  });

  it('should pick the connection of the server a request goes to', () => {
    expect(connectivity.forRequest('/api/gastos?mes=12')).toBe(connectivity.expenses);
    expect(connectivity.forRequest('/api/alongamentos/rotinas')).toBe(connectivity.stretching);
    expect(connectivity.forRequest('/api/abastecimentos/carros')).toBe(connectivity.fueling);
    expect(connectivity.forRequest('/api/abastecimentos-antigos')).toBe(connectivity.expenses);
  });

  it('should pick the connection of the app a page belongs to', () => {
    expect(connectivity.forPage('/')).toBe(connectivity.expenses);
    expect(connectivity.forPage('/gastos/calendario')).toBe(connectivity.expenses);
    expect(connectivity.forPage('/alongamentos/rotinas')).toBe(connectivity.stretching);
    expect(connectivity.forPage('/abastecimentos')).toBe(connectivity.fueling);
    expect(connectivity.forPage('/abastecimentos?carro=1')).toBe(connectivity.fueling);
  });
});
