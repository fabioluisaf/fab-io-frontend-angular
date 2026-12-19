import { DOCUMENT } from '@angular/common';
import {
  HttpContextToken,
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, Observable, switchMap, tap, throwError, timeout } from 'rxjs';
import { ActiveAccount } from './active-account';
import { API_URL } from './api';
import { Connectivity } from './connectivity';
import { offlineCacheKey, readOffline, storeOffline } from './offline-cache';

export const ACCOUNT_HEADER = 'X-Conta-Id';
export const OFFLINE_KEY = new HttpContextToken<string | null>(() => null);
export const READ_TIMEOUT_MS = 5_000;

const UNREACHABLE_STATUSES = new Set([0, 502, 503, 504]);

export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_URL)) {
    return next(request);
  }
  const accountId = inject(ActiveAccount).id();
  const connection = inject(Connectivity).forRequest(request.url);
  const origin = inject(DOCUMENT).location.origin;
  const withAccount = accountId
    ? request.clone({ setHeaders: { [ACCOUNT_HEADER]: accountId } })
    : request;

  if (!isCacheable(request)) {
    return next(withAccount).pipe(
      tap((event) => {
        if (event instanceof HttpResponse) {
          connection.markOnline();
        }
      }),
      catchError((error: unknown) => {
        if (isUnreachable(error)) {
          connection.markOffline();
        }
        return throwError(() => error);
      }),
    );
  }

  const cacheKey = offlineCacheKey(
    request.context.get(OFFLINE_KEY) ?? request.urlWithParams,
    accountId,
    origin,
  );
  const fromNetwork = next(withAccount).pipe(
    timeout({
      each: READ_TIMEOUT_MS,
      with: () =>
        throwError(
          () => new HttpErrorResponse({ status: 0, statusText: 'Timeout', url: request.url }),
        ),
    }),
    tap((event) => {
      if (event instanceof HttpResponse) {
        connection.markOnline();
        void storeOffline(cacheKey, event.body);
      }
    }),
    catchError((error: unknown) => {
      if (!isUnreachable(error)) {
        return throwError(() => error);
      }
      connection.markOffline();
      return fromOfflineCache(
        cacheKey,
        request,
        throwError(() => error),
      );
    }),
  );

  return connection.offline() ? fromOfflineCache(cacheKey, request, fromNetwork) : fromNetwork;
};

function isCacheable(request: HttpRequest<unknown>): boolean {
  return request.method === 'GET' && request.responseType === 'json';
}

function isUnreachable(error: unknown): boolean {
  return error instanceof HttpErrorResponse && UNREACHABLE_STATUSES.has(error.status);
}

function fromOfflineCache(
  key: string,
  request: HttpRequest<unknown>,
  whenMissing: Observable<HttpEvent<unknown>>,
): Observable<HttpEvent<unknown>> {
  return from(readOffline(key)).pipe(
    switchMap((body) =>
      body === undefined
        ? whenMissing
        : [new HttpResponse({ body, status: 200, url: request.urlWithParams })],
    ),
  );
}
