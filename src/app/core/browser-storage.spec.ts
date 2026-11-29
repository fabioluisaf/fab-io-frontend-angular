import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { BrowserStorage } from './browser-storage';

describe('BrowserStorage', () => {
  afterEach(() => localStorage.clear());

  it('should save, read and forget values', () => {
    const storage = TestBed.inject(BrowserStorage);
    expect(storage.get('chave')).toBeNull();

    storage.set('chave', 'valor');
    expect(storage.get('chave')).toBe('valor');

    storage.set('chave', null);
    expect(localStorage.getItem('chave')).toBeNull();
  });

  it('should ignore a browser that blocks the storage', () => {
    const defaultView = Object.defineProperty({}, 'localStorage', {
      get: () => {
        throw new DOMException('Bloqueado', 'SecurityError');
      },
    });
    const document = Object.create(window.document, { defaultView: { value: defaultView } });
    TestBed.configureTestingModule({ providers: [{ provide: DOCUMENT, useValue: document }] });
    const storage = TestBed.inject(BrowserStorage);

    expect(() => storage.set('chave', 'valor')).not.toThrow();
    expect(storage.get('chave')).toBeNull();
  });
});
