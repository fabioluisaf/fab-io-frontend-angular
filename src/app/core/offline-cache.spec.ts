import { clearOffline, keepOfflineAccounts, offlineCacheKey, storeOffline } from './offline-cache';

class MemoryCache {
  readonly entries = new Map<string, string>();

  async put(key: string, response: Response): Promise<void> {
    this.entries.set(key, await response.text());
  }

  async keys(): Promise<Request[]> {
    return [...this.entries.keys()].map((key) => new Request(key));
  }

  async delete(request: Request): Promise<boolean> {
    return this.entries.delete(request.url);
  }
}

describe('offline cache', () => {
  const origin = 'https://gastos.exemplo';
  let cache: MemoryCache;
  let deleted: string[];

  beforeEach(() => {
    cache = new MemoryCache();
    deleted = [];
    vi.stubGlobal('caches', {
      open: async () => cache,
      delete: async (name: string) => {
        deleted.push(name);
        cache.entries.clear();
        return true;
      },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  async function store(accountId: string | null): Promise<string> {
    const key = offlineCacheKey('/api/gastos?page=0', accountId, origin);
    await storeOffline(key, { dados: [] });
    return key;
  }

  it('should forget the accounts that are no longer shared, keeping the own account', async () => {
    const own = await store(null);
    const mother = await store('mae');
    const removed = await store('ex-compartilhada');

    await keepOfflineAccounts(['eu', 'mae']);

    expect([...cache.entries.keys()]).toEqual([own, mother]);
    expect(cache.entries.has(removed)).toBe(false);
  });

  it('should clear the whole cache', async () => {
    await store(null);

    await clearOffline();

    expect(deleted).toEqual(['gastos-api-v1']);
    expect(cache.entries.size).toBe(0);
  });

  it('should do nothing where the browser has no cache storage', async () => {
    vi.stubGlobal('caches', undefined);

    await expect(keepOfflineAccounts([])).resolves.toBeUndefined();
    await expect(clearOffline()).resolves.toBeUndefined();
  });
});
