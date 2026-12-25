import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { FillEditor } from '../fill-editor';
import { FuelingStore } from '../fueling-store';
import { buildCar } from '../testing/fueling-builder';
import { FuelingShell } from './fueling-shell';

describe('FuelingShell', () => {
  let restoreDialogs: () => void;
  const store = { car: signal(buildCar()), apiVersion: signal('1.0.0'), fills: signal([]) };

  beforeEach(() => {
    restoreDialogs = stubDialogs();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: FuelingStore, useValue: store }],
    });
  });

  afterEach(() => {
    restoreDialogs();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  async function render(wide: boolean) {
    vi.stubGlobal('matchMedia', () => ({ matches: wide }));
    const fixture = TestBed.createComponent(FuelingShell);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const click = async (target: Element | null | undefined) => {
      (target as HTMLElement).click();
      await fixture.whenStable();
    };
    const settings = () => element.querySelector<HTMLDialogElement>('app-settings-sheet dialog')!;

    return { element, click, settings };
  }

  it('should keep the floating bar around the page on the phone', async () => {
    const { element, click, settings } = await render(false);

    expect(element.querySelector('router-outlet')).not.toBeNull();
    expect(element.querySelector('app-side-navigation')).toBeNull();

    await click(element.querySelector('app-fueling-control-bar .add'));
    expect(TestBed.inject(FillEditor).request()).toBeNull();
    expect(element.querySelector('app-fill-sheet dialog[open]')).not.toBeNull();

    await click(element.querySelector('app-fueling-control-bar [aria-label="Configurações"]'));
    expect(settings().open).toBe(true);
  });

  it('should use the side navigation on the computer, with the settings as pages', async () => {
    const { element } = await render(true);
    const navigation = element.querySelector('app-side-navigation')!;
    const links = [...navigation.querySelectorAll('.section > .control')].map((control) => [
      control.getAttribute('aria-label'),
      control.getAttribute('href'),
    ]);

    expect(element.querySelector('app-fueling-control-bar, app-settings-sheet')).toBeNull();
    expect(links).toEqual([
      ['Abastecimentos', '/abastecimentos'],
      ['Configurações', '/abastecimentos/configuracoes'],
      ['Voltar ao Fab.io', '/'],
    ]);
  });

  it('should list the settings screens under the settings while expanded', async () => {
    const { element, click } = await render(true);

    await click(element.querySelector('app-side-navigation .toggle'));
    const screens = [...element.querySelectorAll('app-side-navigation .subsection')].map(
      (screen) => [screen.textContent?.trim(), screen.getAttribute('href')],
    );

    expect(screens).toEqual([
      ['Carros', '/abastecimentos/configuracoes/carros'],
      ['Aparência', '/abastecimentos/configuracoes/aparencia'],
      ['Dados e backup', '/abastecimentos/configuracoes/dados'],
      ['Sobre', '/abastecimentos/configuracoes/sobre'],
    ]);
  });

  it('should remember the expanded menu', async () => {
    const { element, click } = await render(true);

    await click(element.querySelector('app-side-navigation .toggle'));

    expect(element.classList).toContain('menu-expanded');
    expect(localStorage.getItem('menu-lateral')).toBe('expanded');
  });
});
