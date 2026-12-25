import { Car, CarChanges, Fill, FillChanges } from './fueling';

export interface CarDto {
  id: string;
  nome: string;
  capacidadeTanque: number;
  alcoolInicial: number;
}

export interface FillDto {
  id: string;
  data: string;
  kmTotal: number;
  precoGasolina: number;
  litrosGasolina: number;
  precoAlcool: number;
  litrosAlcool: number;
  litros: number;
  totalPago: number;
  custoPorLitro: number;
  kmDesdeUltimo: number | null;
  intervaloDias: number | null;
  consumoKmPorLitro: number | null;
  consumoLitrosPorKm: number | null;
  custoPorKm: number | null;
  alcoolNoTanque: number;
  fracaoAlcool: number;
  contaAlcool: {
    capacidadeTanque: number;
    fracaoAnterior: number;
    sobraNoTanque: number;
    alcoolDaSobra: number;
    alcoolAbastecido: number;
    misturaGasolina: number;
    alcoolDaGasolina: number;
  };
}

export function toCar(dto: CarDto): Car {
  return {
    id: dto.id,
    name: dto.nome,
    tankLiters: dto.capacidadeTanque,
    initialEthanolShare: dto.alcoolInicial,
  };
}

export function toCarBody(changes: CarChanges): Omit<CarDto, 'id'> {
  return {
    nome: changes.name,
    capacidadeTanque: changes.tankLiters,
    alcoolInicial: changes.initialEthanolShare,
  };
}

export function toFill(dto: FillDto): Fill {
  return {
    id: dto.id,
    date: dto.data,
    odometer: dto.kmTotal,
    gasolinePrice: dto.precoGasolina,
    gasolineLiters: dto.litrosGasolina,
    ethanolPrice: dto.precoAlcool,
    ethanolLiters: dto.litrosAlcool,
    liters: dto.litros,
    totalPaid: dto.totalPago,
    costPerLiter: dto.custoPorLitro,
    distance: dto.kmDesdeUltimo,
    days: dto.intervaloDias,
    kmPerLiter: dto.consumoKmPorLitro,
    litersPerKm: dto.consumoLitrosPorKm,
    costPerKm: dto.custoPorKm,
    tankEthanolLiters: dto.alcoolNoTanque,
    tankEthanolShare: dto.fracaoAlcool,
    ethanolBreakdown: {
      tankLiters: dto.contaAlcool.capacidadeTanque,
      previousShare: dto.contaAlcool.fracaoAnterior,
      leftoverLiters: dto.contaAlcool.sobraNoTanque,
      leftoverEthanol: dto.contaAlcool.alcoolDaSobra,
      addedEthanol: dto.contaAlcool.alcoolAbastecido,
      gasolineBlend: dto.contaAlcool.misturaGasolina,
      gasolineEthanol: dto.contaAlcool.alcoolDaGasolina,
    },
  };
}

export function toFillBody(changes: FillChanges) {
  return {
    data: changes.date,
    kmTotal: changes.odometer,
    precoGasolina: changes.gasolinePrice,
    litrosGasolina: changes.gasolineLiters,
    precoAlcool: changes.ethanolPrice,
    litrosAlcool: changes.ethanolLiters,
  };
}
