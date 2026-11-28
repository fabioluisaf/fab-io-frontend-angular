import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ActiveAccount } from './active-account';
import { ACCOUNT_HEADER, apiInterceptor } from './api-interceptor';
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
  let connectivity: Connectivity;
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
    connectivity = TestBed.inject(Connectivity);
  });

  afterEach(() => {
    http.verify();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('should send the selected account only when another account is active', () => {
    client.get('/api/gastos').subscribe();
    expect(http.expectOne('/api/gastos').request.headers.has(ACCOUNT_HEADER)).toBe(false);

    TestBed.inject(ActiveAccount).set('conta-da-mae');
    client.get('/api/gastos').subscribe();
    expect(http.expectOne('/api/gastos').request.headers.get(ACCOUNT_HEADER)).toBe('conta-da-mae');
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

  it('should pass business errors through without going offline', async () => {
    const request = firstValueFrom(client.get('/api/gastos/x'));
    http.expectOne('/api/gastos/x').flush(null, { status: 404, statusText: 'Não encontrado' });

    await expect(request).rejects.toMatchObject({ status: 404 });
    expect(connectivity.offline()).toBe(false);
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
