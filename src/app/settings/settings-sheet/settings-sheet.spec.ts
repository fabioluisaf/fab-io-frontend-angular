import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, Subject } from 'rxjs';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { AccountService } from '../../core/account';
import { WEB_VERSION } from '../../core/app-version';
import { DataChanges } from '../../core/data-changes';
import { FontSizeService } from '../../core/font-size';
import { ThemeService } from '../../core/theme';
import { InstitutionsApi } from '../../payment-methods/institutions-api';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { BackupApi } from '../backup-api';
import { SettingsSheet } from './settings-sheet';

describe('SettingsSheet', () => {
  let restoreDialogs: () => void;

  beforeEach(() => {
    restoreDialogs = stubDialogs();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
  });

  afterEach(() => {
    restoreDialogs();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  async function render(download: () => Observable<Blob> = () => of(new Blob())) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: BackupApi, useValue: { download } },
        {
          provide: AccountService,
          useValue: { user: signal({ name: 'Fábio' }), load: () => new Subject() },
        },
        {
          provide: InstitutionsApi,
          useValue: {
            list: () => of([{ id: 'nu', name: 'Nubank', iconUrl: null, color: null }]),
            update: () => of(undefined),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(SettingsSheet);
    const element: HTMLElement = fixture.nativeElement;
    fixture.componentInstance.open();
    await fixture.whenStable();
    const click = async (target: Element | null | undefined) => {
      (target as HTMLElement).click();
      await fixture.whenStable();
    };
    const visible = () => element.querySelector('.slide-view:not([hidden])')!;
    const title = () => visible().querySelector('.title')?.textContent;
    const enter = (label: string) =>
      click(
        [...element.querySelectorAll('.menu-item')].find(
          (item) => item.querySelector('.menu-label')?.textContent === label,
        ),
      );
    const editInstitution = async () => {
      await enter('Instituições');
      await click(visible().querySelector('app-institutions-list .name'));
      const input = visible().querySelector<HTMLInputElement>('.field-input')!;
      input.value = 'Nu';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
    };
    const sheet = element.querySelector('dialog')!;
    const confirmation = () =>
      element.querySelector<HTMLDialogElement>(':scope > app-confirm-dialog dialog')!;
    return {
      fixture,
      element,
      click,
      visible,
      title,
      enter,
      editInstitution,
      sheet,
      confirmation,
    };
  }

  function group(element: Element, label: string): HTMLElement {
    const labelElement = [...element.querySelectorAll('.field-label')].find(
      (candidate) => candidate.textContent === label,
    );
    return element.querySelector(`[aria-labelledby="${labelElement?.id}"]`)!;
  }

  function choices(groupElement: HTMLElement): HTMLInputElement[] {
    return [...groupElement.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  }

  it('should hide the control bar while open and show it again once closed', async () => {
    const { fixture, sheet } = await render();
    const controlBar = TestBed.inject(ControlBarState);

    expect(fixture.componentInstance.isOpen()).toBe(true);
    expect(sheet.open).toBe(true);
    expect(controlBar.hidden()).toBe(true);

    sheet.close();
    expect(fixture.componentInstance.isOpen()).toBe(false);
    expect(controlBar.hidden()).toBe(false);
  });

  it('should slide between the screens of a single sheet and start over when reopened', async () => {
    const { fixture, element, click, visible, title, enter } = await render();
    expect(title()).toBe('Configurações');
    expect([...element.querySelectorAll('.menu-label')].map((label) => label.textContent)).toEqual([
      'Voltar ao Fab.io',
      'Conta',
      'Compartilhamento',
      'Métodos de pagamento',
      'Instituições',
      'Aparência',
      'Dados e backup',
      'Sobre',
    ]);
    expect(element.querySelector('.menu-detail')?.textContent).toBe('Fábio');

    await enter('Instituições');
    expect(title()).toBe('Instituições');
    expect(visible().classList).toContain('forward');
    expect(element.querySelectorAll('dialog.sheet').length).toBe(1);

    await click(visible().querySelector('.add-button'));
    expect(title()).toBe('Nova instituição');
    expect(visible().querySelector('.back-link')?.textContent?.trim()).toBe('Instituições');

    await click(visible().querySelector('.back-link'));
    expect(title()).toBe('Instituições');
    expect(visible().classList).toContain('back');

    fixture.componentInstance.open();
    await fixture.whenStable();
    expect(title()).toBe('Configurações');
  });

  it('should go back one screen with escape and only close from the first one', async () => {
    const { fixture, title, enter, sheet } = await render();
    const escape = async () => {
      const event = new Event('cancel', { cancelable: true });
      sheet.dispatchEvent(event);
      await fixture.whenStable();
      return event.defaultPrevented;
    };
    await enter('Sobre');

    expect(await escape()).toBe(true);
    expect(title()).toBe('Configurações');
    expect(await escape()).toBe(false);
  });

  it('should ask before discarding changes', async () => {
    const { click, visible, title, editInstitution, confirmation } = await render();
    await editInstitution();

    await click(visible().querySelector('.back-link'));
    expect(title()).toBe('Editar instituição');
    expect(confirmation().open).toBe(true);
    expect(confirmation().textContent).toContain('Descartar alterações?');

    await click(confirmation().querySelector('.danger'));
    expect(confirmation().open).toBe(false);
    expect(title()).toBe('Instituições');
  });

  it('should save without asking and go back to the list', async () => {
    const { fixture, visible, title, editInstitution, confirmation } = await render();
    const version = TestBed.inject(DataChanges).institutions();
    await editInstitution();

    visible()
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(confirmation().open).toBe(false);
    expect(title()).toBe('Instituições');
    expect(TestBed.inject(DataChanges).institutions()).toBe(version + 1);
  });

  it('should change the theme and the font size', async () => {
    const { fixture, visible, enter } = await render();
    await enter('Aparência');
    const theme = group(visible(), 'Tema');
    const fontSize = group(visible(), 'Tamanho da fonte');
    expect(choices(theme).find((choice) => choice.checked)?.value).toBe('system');
    expect(choices(fontSize).find((choice) => choice.checked)?.value).toBe('small');

    choices(theme)[1].click();
    choices(fontSize)[2].click();
    await fixture.whenStable();

    expect(TestBed.inject(ThemeService).preference()).toBe('light');
    expect(TestBed.inject(FontSizeService).size()).toBe('large');
  });

  it('should show only the general sections in apps without their own settings', async () => {
    const { fixture, element } = await render();
    fixture.componentRef.setInput('app', 'stretching');
    await fixture.whenStable();

    expect([...element.querySelectorAll('.menu-label')].map((label) => label.textContent)).toEqual([
      'Voltar ao Fab.io',
      'Aparência',
      'Sobre',
    ]);
  });

  it('should lead back to the apps from the top of the menu', async () => {
    const { element } = await render();

    const first = element.querySelector('.slide-view .menu .menu-item');
    expect(first?.textContent).toContain('Voltar ao Fab.io');
    expect(first?.getAttribute('href')).toBe('/');
  });

  it('should show the web version and the API version once known', async () => {
    const { fixture, element, enter } = await render();
    await enter('Sobre');
    const versions = () =>
      [...element.querySelectorAll('.versions dd')].map((item) => item.textContent?.trim());

    expect(versions()).toEqual([WEB_VERSION, 'Indisponível']);

    fixture.componentRef.setInput('apiVersion', '2.3.0');
    await fixture.whenStable();
    expect(versions()).toEqual([WEB_VERSION, '2.3.0']);
  });

  it('should download the backup zip named with today', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 21, 19, 30));
    const zip = new Blob(['PK']);
    URL.createObjectURL = vi.fn(() => 'blob:backup');
    URL.revokeObjectURL = vi.fn();
    const { element, enter, click } = await render(() => of(zip));
    await enter('Dados e backup');
    const clickLink = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe('backup-gastos-2026-11-21.zip');
      expect(this.href).toBe('blob:backup');
    });

    await click(element.querySelector('.backup-button'));

    expect(URL.createObjectURL).toHaveBeenCalledWith(zip);
    expect(clickLink).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:backup');
    clickLink.mockRestore();
    vi.useRealTimers();
  });

  it('should show progress and an error when the backup fails', async () => {
    const response = new Subject<Blob>();
    const { fixture, element, enter, click } = await render(() => response);
    await enter('Dados e backup');
    const button: HTMLButtonElement = element.querySelector('.backup-button')!;

    await click(button);
    expect(button.disabled).toBe(true);
    expect(button.textContent?.trim()).toBe('Gerando backup…');

    response.error(new Error());
    await fixture.whenStable();
    expect(button.disabled).toBe(false);
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível gerar o backup',
    );
  });

  it('should give the control bar back when it leaves the screen still open', async () => {
    const { fixture } = await render();
    const controlBar = TestBed.inject(ControlBarState);
    expect(controlBar.hidden()).toBe(true);

    fixture.destroy();

    expect(controlBar.hidden()).toBe(false);
  });
});
