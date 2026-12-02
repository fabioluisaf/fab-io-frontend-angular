const CACHE_NAME = 'gastos-api-v1';
const OWN_ACCOUNT = 'propria';
const ACCOUNT_PARAM = '__conta';

export function offlineCacheKey(url: string, accountId: string | null, origin: string): string {
  const key = new URL(url, origin);
  key.searchParams.set(ACCOUNT_PARAM, accountId ?? OWN_ACCOUNT);
  return key.toString();
}

export async function storeOffline(key: string, body: unknown): Promise<void> {
  try {
    const cache = await globalThis.caches?.open(CACHE_NAME);
    await cache?.put(
      key,
      new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } }),
    );
  } catch {
    return;
  }
}

export async function readOffline(key: string): Promise<unknown> {
  try {
    const cache = await globalThis.caches?.open(CACHE_NAME);
    const response = await cache?.match(key);
    return response ? await response.json() : undefined;
  } catch {
    return undefined;
  }
}

export async function keepOfflineAccounts(accountIds: readonly string[]): Promise<void> {
  try {
    const cache = await globalThis.caches?.open(CACHE_NAME);
    if (!cache) {
      return;
    }
    const kept = new Set([OWN_ACCOUNT, ...accountIds]);
    const requests = await cache.keys();
    await Promise.all(
      requests
        .filter((request) => !kept.has(new URL(request.url).searchParams.get(ACCOUNT_PARAM) ?? ''))
        .map((request) => cache.delete(request)),
    );
  } catch {
    return;
  }
}

export async function clearOffline(): Promise<void> {
  try {
    await globalThis.caches?.delete(CACHE_NAME);
  } catch {
    return;
  }
}
