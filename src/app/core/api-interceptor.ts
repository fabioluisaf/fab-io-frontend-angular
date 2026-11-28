import { DOCUMENT } from '@angular/common';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, Observable, switchMap, tap, throwError } from 'rxjs';
import { ActiveAccount } from './active-account';
import { API_URL } from './api';
import { Connectivity } from './connectivity';
import { offlineCacheKey, readOffline, storeOffline } from './offline-cache';

export const ACCOUNT_HEADER = 'X-Conta-Id';

const UNREACHABLE_STATUSES = new Set([0, 502, 503, 504]);

export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_URL)) {
    return next(request);
  }
  const accountId = inject(ActiveAccount).id();
  const connectivity = inject(Connectivity);
  const origin = inject(DOCUMENT).location.origin;
  const withAccount = accountId
    ? request.clone({ setHeaders: { [ACCOUNT_HEADER]: accountId } })
    : request;
  const cacheKey = isCacheable(request)
    ? offlineCacheKey(request.urlWithParams, accountId, origin)
    : null;

  return next(withAccount).pipe(
    tap((event) => {
      if (event instanceof HttpResponse) {
        connectivity.markOnline();
        if (cacheKey) {
          void storeOffline(cacheKey, event.body);
        }
      }
    }),
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || !UNREACHABLE_STATUSES.has(error.status)) {
        return throwError(() => error);
      }
      connectivity.markOffline();
      return cacheKey ? fromOfflineCache(cacheKey, request, error) : throwError(() => error);
    }),
  );
};

function isCacheable(request: HttpRequest<unknown>): boolean {
  return request.method === 'GET' && request.responseType === 'json';
}

function fromOfflineCache(
  key: string,
  request: HttpRequest<unknown>,
  error: HttpErrorResponse,
): Observable<HttpEvent<unknown>> {
  return from(readOffline(key)).pipe(
    switchMap((body) =>
      body === undefined
        ? throwError(() => error)
        : [new HttpResponse({ body, status: 200, url: request.urlWithParams })],
    ),
  );
}
