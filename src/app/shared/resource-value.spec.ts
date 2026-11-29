import { resource, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { lastLoadedValue, valueOr } from './resource-value';

describe('resource values', () => {
  async function settle(): Promise<void> {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  it('should fall back while loading and after a failure instead of throwing', async () => {
    const failing = TestBed.runInInjectionContext(() =>
      resource({ loader: () => Promise.reject<string[]>(new Error()) }),
    );
    expect(valueOr(failing, [])).toEqual([]);

    await settle();
    expect(failing.status()).toBe('error');
    expect(valueOr(failing, [])).toEqual([]);
  });

  it('should keep the last value while the next one loads or fails', async () => {
    const request = signal('primeiro');
    const source = TestBed.runInInjectionContext(() =>
      resource({
        params: () => request(),
        loader: ({ params }) =>
          params === 'falha' ? Promise.reject<string>(new Error()) : Promise.resolve(params),
      }),
    );
    const shown = TestBed.runInInjectionContext(() => lastLoadedValue(source));
    expect(shown()).toBeUndefined();

    await settle();
    expect(shown()).toBe('primeiro');

    request.set('falha');
    TestBed.tick();
    expect(shown()).toBe('primeiro');

    await settle();
    expect(source.status()).toBe('error');
    expect(shown()).toBe('primeiro');
  });
});
