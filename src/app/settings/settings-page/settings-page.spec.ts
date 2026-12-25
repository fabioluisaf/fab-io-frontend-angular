import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { routes } from '../../app.routes';
import { AccountService } from '../../core/account';
import { FuelingStore } from '../../fueling/fueling-store';
import { InstitutionsApi } from '../../payment-methods/institutions-api';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { BackupApi } from '../backup-api';
import { SettingsPage } from './settings-page';

describe('SettingsPage', () => {
  let restoreDialogs: () => void;
  const settingsRoute = (app: string) => ({
    ...routes
      .find(({ path }) => path === app)!
      .children!.find(({ path }) => path === 'configuracoes/:tela')!,
    path: `${app}/configuracoes/:tela`,
  });

  beforeEach(() => {
    restoreDialogs = stubDialogs();
    vi.stubGlobal('scrollTo', vi.fn());
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [settingsRoute('gastos'), settingsRoute('abastecimentos'), { path: '**', children: [] }],
          withComponentInputBinding(),
        ),
        { provide: BackupApi, useValue: {} },
        {
          provide: AccountService,
          useValue: { user: signal({ name: 'Fulano' }), apiVersion: signal('2.9.3') },
        },
        {
          provide: FuelingStore,
          useValue: {
            apiVersion: signal('1.0.0'),
            cars: signal([
              { id: 'celta', name: 'Celta', tankLiters: 54, initialEthanolShare: 0.48 },
            ]),
            car: signal(null),
            carsLoaded: signal(true),
            carsFailed: signal(false),
            fills: signal([]),
            fillsLoaded: signal(true),
          },
        },
        {
          provide: InstitutionsApi,
          useValue: {
            list: () => of([{ id: 'nu', name: 'Nubank', iconUrl: null, color: null }]),
          },
        },
      ],
    });
  });

  afterEach(() => {
    restoreDialogs();
    vi.unstubAllGlobals();
  });

  async function open(path: string, app = 'gastos') {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/${app}/configuracoes/${path}`, SettingsPage);
    const element = harness.routeNativeElement!;
    const title = () => element.querySelector('.slide-view:not([hidden]) .title')?.textContent;
    const click = async (target: Element | null | undefined) => {
      (target as HTMLElement).click();
      await harness.fixture.whenStable();
    };
    const menuItem = (label: string) =>
      [...element.querySelectorAll('.menu-item')].find(
        (item) => item.querySelector('.menu-label')?.textContent === label,
      );
    return { harness, element, title, click, menuItem };
  }

  it('should show the chosen screen on the page, without a sheet', async () => {
    const { element, title, click, menuItem } = await open('sobre');

    expect(title()).toBe('Sobre');
    expect(element.querySelector('.versions')?.textContent).toContain('2.9.3');
    expect(element.querySelector('dialog.sheet, .back-link')).toBeNull();
    expect(menuItem('Sobre')?.getAttribute('aria-current')).toBe('page');

    await click(menuItem('Instituições'));
    expect(TestBed.inject(Router).url).toBe('/gastos/configuracoes/instituicoes');
    expect(title()).toBe('Instituições');
  });

  it('should ask before leaving a form with changes', async () => {
    const { harness, element, title, click, menuItem } = await open('instituicoes');
    await click(await vi.waitUntil(() => element.querySelector('app-institutions-list .name')));
    const input = await vi.waitUntil(() => element.querySelector<HTMLInputElement>('.field-input'));
    input.value = 'Nu';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await harness.fixture.whenStable();

    await click(menuItem('Sobre'));
    const confirmation = element.querySelector<HTMLDialogElement>(
      ':scope > app-confirm-dialog dialog',
    )!;
    expect(confirmation.open).toBe(true);
    expect(title()).toBe('Editar instituição');

    await click(confirmation.querySelector('.danger'));
    expect(TestBed.inject(Router).url).toBe('/gastos/configuracoes/sobre');
    expect(title()).toBe('Sobre');
  });

  it('should show the settings of the fueling app in its own pages', async () => {
    const { element, title, click, menuItem } = await open('sobre', 'abastecimentos');
    const labels = () =>
      [...element.querySelectorAll('.menu-label')].map(({ textContent }) => textContent);

    expect(labels()).toEqual(['Carros', 'Aparência', 'Dados e backup', 'Sobre']);
    expect(element.querySelector('.versions')?.textContent).toContain('1.0.0');

    await click(menuItem('Carros'));

    expect(TestBed.inject(Router).url).toBe('/abastecimentos/configuracoes/carros');
    expect(title()).toBe('Carros');
    expect(element.querySelector('app-cars-list')?.textContent).toContain('Celta');
  });

  it('should fall back to the first screen of the app for an unknown one', async () => {
    const { title } = await open('metodos-pagamento', 'abastecimentos');

    expect(title()).toBe('Carros');
  });
});
