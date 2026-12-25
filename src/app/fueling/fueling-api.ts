import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiResponse, FUELING_API_URL } from '../core/api';
import { Car, CarChanges, Fill, FillChanges } from './fueling';
import { CarDto, FillDto, toCar, toCarBody, toFill, toFillBody } from './fueling-dto';

export interface CarList {
  cars: Car[];
  apiVersion: string | null;
}

const CARS_URL = `${FUELING_API_URL}/carros`;

function carUrl(carId: string): string {
  return `${CARS_URL}/${encodeURIComponent(carId)}`;
}

function fillsUrl(carId: string): string {
  return `${carUrl(carId)}/abastecimentos`;
}

function fillUrl(carId: string, fillId: string): string {
  return `${fillsUrl(carId)}/${encodeURIComponent(fillId)}`;
}

@Injectable({ providedIn: 'root' })
export class FuelingApi {
  private readonly http = inject(HttpClient);

  cars(): Observable<CarList> {
    return this.http
      .get<ApiResponse<CarDto[]>>(CARS_URL)
      .pipe(map(({ dados, versao }) => ({ cars: dados.map(toCar), apiVersion: versao ?? null })));
  }

  createCar(changes: CarChanges): Observable<Car> {
    return this.http
      .post<ApiResponse<CarDto>>(CARS_URL, toCarBody(changes))
      .pipe(map(({ dados }) => toCar(dados)));
  }

  updateCar(id: string, changes: CarChanges): Observable<Car> {
    return this.http
      .put<ApiResponse<CarDto>>(carUrl(id), toCarBody(changes))
      .pipe(map(({ dados }) => toCar(dados)));
  }

  deleteCar(id: string): Observable<void> {
    return this.http.delete<void>(carUrl(id));
  }

  fills(carId: string): Observable<Fill[]> {
    return this.http
      .get<ApiResponse<FillDto[]>>(fillsUrl(carId))
      .pipe(map(({ dados }) => dados.map(toFill)));
  }

  createFill(carId: string, changes: FillChanges): Observable<Fill> {
    return this.http
      .post<ApiResponse<FillDto>>(fillsUrl(carId), toFillBody(changes))
      .pipe(map(({ dados }) => toFill(dados)));
  }

  updateFill(carId: string, id: string, changes: FillChanges): Observable<Fill> {
    return this.http
      .put<ApiResponse<FillDto>>(fillUrl(carId, id), toFillBody(changes))
      .pipe(map(({ dados }) => toFill(dados)));
  }

  deleteFill(carId: string, id: string): Observable<void> {
    return this.http.delete<void>(fillUrl(carId, id));
  }
}
