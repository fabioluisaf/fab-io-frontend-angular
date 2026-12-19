import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ActiveAccount } from './active-account';
import { ACCOUNT_HEADER, apiInterceptor, OFFLINE_KEY, READ_TIMEOUT_MS } from './api-interceptor';
import { Connectivity } from './connectivity';

class MemoryCache {
  private readonly entries = new Map<string, string>();

  async put(key: string, response: Response): Promise<void> {
    this.entries.set(key, await response.text());
  }

  async match(key: string): Promise<Response | undefined> {
    const body = this.entries.get(key);
    return body === undefined ? undefined : new Response(body);
  }
}

describe('apiInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let connectivity: Connectivity['expenses'];
  let cache: MemoryCache;

  beforeEach(() => {
    localStorage.clear();
    cache = new MemoryCache();
    vi.stubGlobal('caches', { open: async () => cache });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    connectivity = TestBed.inject(Connectivity).expenses;
  });

  afterEach(() => {
    http.verify();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('should send the selected account only when another account is active', () => {
    client.get('/api/gastos').subscribe();
    const own = http.expectOne('/api/gastos');
    expect(own.request.headers.has(ACCOUNT_HEADER)).toBe(false);
    own.flush({ dados: [] });

    TestBed.inject(ActiveAccount).set('conta-da-mae');
    client.get('/api/gastos').subscribe();
    const other = http.expectOne('/api/gastos');
    expect(other.request.headers.get(ACCOUNT_HEADER)).toBe('conta-da-mae');
    other.flush({ dados: [] });
  });

  it('should leave requests outside the API untouched', () => {
    TestBed.inject(ActiveAccount).set('conta-da-mae');
    client.get('/manifest.webmanifest').subscribe();

    expect(http.expectOne('/manifest.webmanifest').request.headers.has(ACCOUNT_HEADER)).toBe(false);
  });

  it('should answer from the last saved copy when the server cannot be reached', async () => {
    const online = firstValueFrom(client.get('/api/gastos?mes=11'));
    http.expectOne('/api/gastos?mes=11').flush({ dados: ['mercado'] });
    await online;
    await vi.waitFor(async () =>
      expect(await cache.match(cachedKey('/api/gastos?mes=11'))).toBeDefined(),
    );
    expect(connectivity.lastSync()).not.toBeNull();

    const offline = firstValueFrom(client.get('/api/gastos?mes=11'));
    http.expectOne('/api/gastos?mes=11').error(new ProgressEvent('error'), { status: 0 });

    await expect(offline).resolves.toEqual({ dados: ['mercado'] });
    expect(connectivity.offline()).toBe(true);
  });

  it('should keep the copies of each account apart', async () => {
    const own = firstValueFrom(client.get('/api/gastos'));
    http.expectOne('/api/gastos').flush({ dados: ['meu'] });
    await own;
    await vi.waitFor(async () => expect(await cache.match(cachedKey('/api/gastos'))).toBeDefined());

    TestBed.inject(ActiveAccount).set('conta-da-mae');
    const other = firstValueFrom(client.get('/api/gastos'));
    http.expectOne('/api/gastos').flush(null, { status: 503, statusText: 'Indisponível' });

    await expect(other).rejects.toMatchObject({ status: 503 });
    expect(connectivity.offline()).toBe(true);
  });

  it('should keep the expenses online when only the stretching server is down', async () => {
    const { expenses, stretching } = TestBed.inject(Connectivity);
    const request = firstValueFrom(client.get('/api/alongamentos/rotinas'));
    http
      .expectOne('/api/alongamentos/rotinas')
      .flush(null, { status: 503, statusText: 'Indisponível' });

    await expect(request).rejects.toMatchObject({ status: 503 });
    expect(stretching.offline()).toBe(true);
    expect(expenses.offline()).toBe(false);

    const expensesRequest = firstValueFrom(client.get('/api/gastos'));
    http.expectOne('/api/gastos').flush({ dados: [] });
    await expensesRequest;
    expect(stretching.offline()).toBe(true);
  });

  it('should pass business errors through without going offline', async () => {
    const request = firstValueFrom(client.get('/api/gastos/x'));
    http.expectOne('/api/gastos/x').flush(null, { status: 404, statusText: 'Não encontrado' });

    await expect(request).rejects.toMatchObject({ status: 404 });
    expect(connectivity.offline()).toBe(false);
  });

  it('should give up waiting and answer from the saved copy when the server hangs', async () => {
    await cache.put(cachedKey('/api/previsao'), new Response(JSON.stringify({ dados: ['luz'] })));
    vi.useFakeTimers();

    try {
      const hanging = firstValueFrom(client.get('/api/previsao'));
      const pending = http.expectOne('/api/previsao');
      await vi.advanceTimersByTimeAsync(READ_TIMEOUT_MS);

      await expect(hanging).resolves.toEqual({ dados: ['luz'] });
      expect(pending.cancelled).toBe(true);
      expect(connectivity.offline()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('should answer from the saved copy right away while offline', async () => {
    await cache.put(cachedKey('/api/previsao'), new Response(JSON.stringify({ dados: ['luz'] })));
    connectivity.markOffline();

    await expect(firstValueFrom(client.get('/api/previsao'))).resolves.toEqual({ dados: ['luz'] });
    http.expectNone('/api/previsao');
  });

  it('should still try the server while offline when there is no saved copy', async () => {
    connectivity.markOffline();
    const request = firstValueFrom(client.get('/api/previsao'));

    await vi.waitFor(() => http.expectOne('/api/previsao').flush({ dados: ['luz'] }));
    await expect(request).resolves.toEqual({ dados: ['luz'] });
    expect(connectivity.offline()).toBe(false);
  });

  it('should save the copy under the given key so it survives changing parameters', async () => {
    const context = () =>
      new HttpContext().set(OFFLINE_KEY, '/api/recorrentes/pendentes?offline=x');
    const online = firstValueFrom(
      client.get('/api/recorrentes/pendentes?fim=2026-12-02', { context: context() }),
    );
    http.expectOne('/api/recorrentes/pendentes?fim=2026-12-02').flush({ dados: ['agua'] });
    await online;
    await vi.waitFor(async () =>
      expect(await cache.match(cachedKey('/api/recorrentes/pendentes?offline=x'))).toBeDefined(),
    );

    const offline = firstValueFrom(
      client.get('/api/recorrentes/pendentes?fim=2026-12-03', { context: context() }),
    );
    http
      .expectOne('/api/recorrentes/pendentes?fim=2026-12-03')
      .error(new ProgressEvent('error'), { status: 0 });

    await expect(offline).resolves.toEqual({ dados: ['agua'] });
  });

  it('should not save copies of writes', async () => {
    const request = firstValueFrom(client.post('/api/gastos', {}));
    http.expectOne('/api/gastos').flush({ dados: { id: '1' } });
    await request;

    expect(await cache.match(cachedKey('/api/gastos'))).toBeUndefined();
  });
});

function cachedKey(url: string): string {
  const key = new URL(url, location.origin);
  key.searchParams.set('__conta', 'propria');
  return key.toString();
}
