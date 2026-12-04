import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  Injector,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  LucideAArrowDown,
  LucideAArrowUp,
  LucideALargeSmall,
  LucideChevronLeft,
  LucideChevronRight,
  LucideDatabase,
  LucideDownload,
  LucideInfo,
  LucideLandmark,
  LucideLayoutGrid,
  LucideMoon,
  LucidePalette,
  LucidePlus,
  LucideShare2,
  LucideSun,
  LucideSunMoon,
  LucideUser,
  LucideWalletCards,
} from '@lucide/angular';
import { defer, EMPTY } from 'rxjs';
import { ControlBarState } from '../../control-bar/control-bar-state';
import { AccountService } from '../../core/account';
import { WEB_VERSION } from '../../core/app-version';
import { DataChanges } from '../../core/data-changes';
import { FontSize, FontSizeService } from '../../core/font-size';
import { ThemePreference, ThemeService } from '../../core/theme';
import { InstitutionForm } from '../../creation/institution-form/institution-form';
import { PaymentMethodForm } from '../../creation/payment-method-form/payment-method-form';
import { Institution } from '../../payment-methods/institution';
import { InstitutionsList } from '../../payment-methods/institutions-list/institutions-list';
import { PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodsWallet } from '../../payment-methods/payment-methods-wallet/payment-methods-wallet';
import { BottomSheet, CloseReason } from '../../shared/bottom-sheet/bottom-sheet';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { todayIsoDate } from '../../shared/iso-date';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { AccountSection } from '../account-section/account-section';
import { BackupApi } from '../backup-api';
import { SharingSection } from '../sharing-section/sharing-section';

type MenuScreen =
  'account' | 'sharing' | 'methods' | 'institutions' | 'appearance' | 'data' | 'about';

export type SettingsApp = 'expenses' | 'stretching';

const MENUS: Readonly<Record<SettingsApp, readonly (readonly MenuScreen[])[]>> = {
  expenses: [
    ['account', 'sharing'],
    ['methods', 'institutions'],
    ['appearance', 'data', 'about'],
  ],
  stretching: [['appearance', 'about']],
};

type Screen =
  | { kind: MenuScreen }
  | { kind: 'method-form'; method: PaymentMethod | null }
  | { kind: 'institution-form'; institution: Institution | null };

interface Departure {
  scrollTop: number;
  opener: HTMLElement | null;
}

const MENU_TITLES: Readonly<Record<MenuScreen, string>> = {
  account: 'Conta',
  sharing: 'Compartilhamento',
  methods: 'Métodos de pagamento',
  institutions: 'Instituições',
  appearance: 'Aparência',
  data: 'Dados e backup',
  about: 'Sobre',
};

const ROOT_TITLE = 'Configurações';

function titleOf(screen: Screen | undefined): string {
  if (!screen) {
    return ROOT_TITLE;
  }
  switch (screen.kind) {
    case 'method-form':
      return screen.method ? 'Editar método' : 'Novo método';
    case 'institution-form':
      return screen.institution ? 'Editar instituição' : 'Nova instituição';
    default:
      return MENU_TITLES[screen.kind];
  }
}

@Component({
  selector: 'app-settings-sheet',
  imports: [
    AccountSection,
    BottomSheet,
    ConfirmDialog,
    InstitutionForm,
    InstitutionsList,
    LucideAArrowDown,
    LucideAArrowUp,
    LucideALargeSmall,
    LucideChevronLeft,
    LucideChevronRight,
    LucideDatabase,
    LucideDownload,
    LucideInfo,
    LucideLandmark,
    LucideLayoutGrid,
    LucideMoon,
    LucidePalette,
    LucidePlus,
    LucideShare2,
    LucideSun,
    LucideSunMoon,
    LucideUser,
    LucideWalletCards,
    PaymentMethodForm,
    PaymentMethodsWallet,
    RouterLink,
    SegmentedSelector,
    SharingSection,
  ],
  templateUrl: './settings-sheet.html',
  styleUrl: './settings-sheet.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsSheet {
  protected readonly themes = inject(ThemeService);
  protected readonly fontSizes = inject(FontSizeService);
  protected readonly accounts = inject(AccountService);
  protected readonly webVersion = WEB_VERSION;
  private readonly controlBar = inject(ControlBarState);
  private readonly dataChanges = inject(DataChanges);
  private readonly backupApi = inject(BackupApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly sheet = viewChild.required(BottomSheet);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly openState = signal(false);
  private departures: Departure[] = [];

  readonly isOpen = this.openState.asReadonly();
  protected readonly rootTitle = ROOT_TITLE;
  protected readonly titleOf = titleOf;
  protected readonly screens = signal<readonly Screen[]>([]);
  protected readonly entrance = signal<'forward' | 'back' | null>(null);
  protected readonly label = computed(() => titleOf(this.screens().at(-1)));
  private readonly dirty = signal(false);
  protected readonly backupState = signal<'idle' | 'loading' | 'failed'>('idle');

  readonly app = input<SettingsApp>('expenses');

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.openState()) {
        this.controlBar.show();
      }
    });
  }
  readonly apiVersion = input<string | null>(null);

  protected readonly menu = computed(() => MENUS[this.app()]);
  protected readonly menuTitles = MENU_TITLES;

  protected readonly themeOptions: SelectorOption<ThemePreference>[] = [
    { value: 'system', label: 'Sistema' },
    { value: 'light', label: 'Claro' },
    { value: 'dark', label: 'Escuro' },
  ];
  protected readonly fontSizeOptions: SelectorOption<FontSize>[] = [
    { value: 'small', label: 'Pequena' },
    { value: 'medium', label: 'Média' },
    { value: 'large', label: 'Grande' },
  ];
  protected readonly menuDetails = computed<Partial<Record<MenuScreen, string>>>(() => ({
    account: this.accounts.user()?.name,
    appearance: this.themeOptions.find(({ value }) => value === this.themes.preference())?.label,
    about: WEB_VERSION,
  }));

  protected readonly closeGuard = (reason: CloseReason): boolean => {
    if (reason === 'escape' && this.screens().length > 0) {
      this.back();
      return false;
    }
    if (!this.dirty()) {
      return true;
    }
    this.confirmDiscard(() => this.sheet().close());
    return false;
  };

  open(): void {
    this.screens.set([]);
    this.departures = [];
    this.entrance.set(null);
    this.dirty.set(false);
    this.openState.set(true);
    this.sheet().open();
    this.controlBar.hide();
  }

  protected push(screen: Screen): void {
    const opener = document.activeElement;
    this.departures.push({
      scrollTop: this.sheet().scrollTop(),
      opener: opener instanceof HTMLElement ? opener : null,
    });
    this.dirty.set(false);
    this.entrance.set('forward');
    this.screens.update((screens) => [...screens, screen]);
    this.afterRender(() => {
      this.sheet().scrollTo(0);
      this.sheet().focus();
    });
  }

  protected back(): void {
    if (this.dirty()) {
      this.confirmDiscard(() => this.pop());
    } else {
      this.pop();
    }
  }

  protected markDirty(): void {
    const { kind } = this.screens().at(-1) ?? {};
    if (kind === 'method-form' || kind === 'institution-form') {
      this.dirty.set(true);
    }
  }

  protected methodSaved(): void {
    this.dataChanges.paymentMethodSaved();
    this.pop();
  }

  protected institutionSaved(): void {
    this.dataChanges.institutionSaved();
    this.pop();
  }

  protected downloadBackup(): void {
    this.backupState.set('loading');
    this.backupApi
      .download()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (zip) => {
          saveFile(zip, `backup-gastos-${todayIsoDate()}.zip`);
          this.backupState.set('idle');
        },
        error: () => this.backupState.set('failed'),
      });
  }

  protected onClosed(): void {
    this.openState.set(false);
    this.dirty.set(false);
    this.controlBar.show();
  }

  private pop(): void {
    const departure = this.departures.pop();
    this.dirty.set(false);
    this.entrance.set('back');
    this.screens.update((screens) => screens.slice(0, -1));
    this.afterRender(() => {
      this.sheet().scrollTo(departure?.scrollTop ?? 0);
      departure?.opener?.focus({ preventScroll: true });
    });
  }

  private confirmDiscard(discard: () => void): void {
    this.confirmDialog().open({
      title: 'Descartar alterações?',
      message: 'O que você mudou ainda não foi salvo.',
      confirmLabel: 'Descartar',
      runningLabel: 'Descartando…',
      errorMessage: 'Não foi possível descartar.',
      run: () =>
        defer(() => {
          this.dirty.set(false);
          discard();
          return EMPTY;
        }),
    });
  }

  private afterRender(action: () => void): void {
    afterNextRender(action, { injector: this.injector });
  }
}

function saveFile(content: Blob, name: string): void {
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
