const CACHE_NAME = 'gastos-api-v1';
const OWN_ACCOUNT = 'propria';

export function offlineCacheKey(url: string, accountId: string | null, origin: string): string {
  const key = new URL(url, origin);
  key.searchParams.set('__conta', accountId ?? OWN_ACCOUNT);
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
