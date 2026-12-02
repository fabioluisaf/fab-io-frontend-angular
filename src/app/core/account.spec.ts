import { DOCUMENT } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AccountService } from './account';
import { ActiveAccount } from './active-account';

describe('AccountService', () => {
  let http: HttpTestingController;
  let reload: ReturnType<typeof vi.fn>;

  const me = {
    id: 'eu',
    nome: 'Fábio',
    contas: [
      { id: 'eu', nome: 'Fábio', permissao: 'DONO' },
      { id: 'mae', nome: 'Mãe', permissao: 'LEITURA' },
    ],
  };

  function setup(): AccountService {
    reload = vi.fn();
    const document = Object.create(window.document) as Document;
    Object.defineProperty(document, 'defaultView', {
      value: { localStorage: window.localStorage, location: { reload } },
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: DOCUMENT, useValue: document },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(AccountService);
  }

  beforeEach(() => localStorage.clear());

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('should load the user, keep a copy for offline use and start on the own account', () => {
    const accounts = setup();
    accounts.load().subscribe();
    http.expectOne('/api/me').flush({ dados: me, versao: '2.3.0' });

    expect(accounts.apiVersion()).toBe('2.3.0');
    expect(accounts.user()).toEqual({
      id: 'eu',
      name: 'Fábio',
      accounts: [
        { id: 'eu', name: 'Fábio', permission: 'DONO' },
        { id: 'mae', name: 'Mãe', permission: 'LEITURA' },
      ],
    });
    expect(JSON.parse(localStorage.getItem('usuario') ?? 'null')).toEqual(accounts.user());
    expect(accounts.active()?.id).toBe('eu');
    expect(accounts.viewingShared()).toBe(false);
    expect(accounts.canEdit()).toBe(true);
  });

  it('should switch to a shared account, block edits when read-only and reload the page', () => {
    const accounts = setup();
    accounts.load().subscribe();
    http.expectOne('/api/me').flush({ dados: me });

    accounts.select('mae');

    expect(TestBed.inject(ActiveAccount).id()).toBe('mae');
    expect(accounts.viewingShared()).toBe(true);
    expect(accounts.canEdit()).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);

    accounts.select('eu');
    expect(TestBed.inject(ActiveAccount).id()).toBeNull();
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('should go back to the own account when a share was revoked', () => {
    localStorage.setItem('conta-ativa', 'revogada');
    const accounts = setup();
    accounts.load().subscribe();
    http.expectOne('/api/me').flush({ dados: me });

    expect(TestBed.inject(ActiveAccount).id()).toBeNull();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('should keep only the offline data of the current accounts, or drop all of it for another user', async () => {
    const open = vi.fn(async () => ({ keys: async () => [], delete: async () => true }));
    const deleteCache = vi.fn(async () => true);
    vi.stubGlobal('caches', { open, delete: deleteCache });
    const accounts = setup();

    accounts.load().subscribe();
    http.expectOne('/api/me').flush({ dados: me });
    await vi.waitFor(() => expect(open).toHaveBeenCalled());
    expect(deleteCache).not.toHaveBeenCalled();

    accounts.load().subscribe();
    http.expectOne('/api/me').flush({ dados: { ...me, id: 'outra-pessoa' } });
    await vi.waitFor(() => expect(deleteCache).toHaveBeenCalledWith('gastos-api-v1'));
    vi.unstubAllGlobals();
  });
});
