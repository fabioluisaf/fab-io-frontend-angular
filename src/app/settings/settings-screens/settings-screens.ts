import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LucideChevronLeft, LucideDownload, LucidePlus } from '@lucide/angular';
import { WEB_VERSION } from '../../core/app-version';
import { DataChanges } from '../../core/data-changes';
import { InstitutionForm } from '../../creation/institution-form/institution-form';
import { CarForm } from '../../fueling/car-form/car-form';
import { CarsList } from '../../fueling/cars-list/cars-list';
import { Car } from '../../fueling/fueling';
import { FuelingStore } from '../../fueling/fueling-store';
import { PaymentMethodForm } from '../../creation/payment-method-form/payment-method-form';
import { Institution } from '../../payment-methods/institution';
import { InstitutionsList } from '../../payment-methods/institutions-list/institutions-list';
import { PaymentMethod } from '../../payment-methods/payment-method';
import { PaymentMethodsWallet } from '../../payment-methods/payment-methods-wallet/payment-methods-wallet';
import { todayIsoDate } from '../../shared/iso-date';
import { AccountSection } from '../account-section/account-section';
import { AppearanceSection } from '../appearance-section/appearance-section';
import { BackupApi } from '../backup-api';
import { SettingsMenu } from '../settings-menu/settings-menu';
import { SETTINGS_TITLES, SettingsApp, SettingsScreen } from '../settings-options';
import { SharingSection } from '../sharing-section/sharing-section';

export interface ScreenScroller {
  scrollTop(): number;
  scrollTo(top: number): void;
  focus(): void;
}

type Screen =
  | { kind: SettingsScreen }
  | { kind: 'method-form'; method: PaymentMethod | null }
  | { kind: 'institution-form'; institution: Institution | null }
  | { kind: 'car-form'; car: Car | null };

interface Departure {
  scrollTop: number;
  opener: HTMLElement | null;
}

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
    case 'car-form':
      return screen.car ? 'Editar carro' : 'Novo carro';
    default:
      return SETTINGS_TITLES[screen.kind];
  }
}

@Component({
  selector: 'app-settings-screens',
  imports: [
    AccountSection,
    AppearanceSection,
    CarForm,
    CarsList,
    InstitutionForm,
    InstitutionsList,
    LucideChevronLeft,
    LucideDownload,
    LucidePlus,
    PaymentMethodForm,
    PaymentMethodsWallet,
    SettingsMenu,
    SharingSection,
  ],
  templateUrl: './settings-screens.html',
  styleUrl: './settings-screens.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsScreens {
  private readonly dataChanges = inject(DataChanges);
  private readonly backupApi = inject(BackupApi);
  private readonly fuelingStore = inject(FuelingStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private departures: Departure[] = [];

  readonly app = input<SettingsApp>('expenses');
  readonly apiVersion = input<string | null>(null);
  readonly scroller = input.required<ScreenScroller>();
  readonly start = input<SettingsScreen | null>(null);
  readonly pinned = input(false, { transform: booleanAttribute });
  readonly discardRequested = output<() => void>();

  protected readonly webVersion = WEB_VERSION;
  protected readonly rootTitle = ROOT_TITLE;
  protected readonly titleOf = titleOf;
  protected readonly screens = linkedSignal<readonly Screen[]>(() => {
    const start = this.start();
    return start ? [{ kind: start }] : [];
  });
  protected readonly entrance = signal<'forward' | 'back' | null>(null);
  protected readonly backupState = signal<'idle' | 'loading' | 'failed'>('idle');
  private readonly dirtyState = signal(false);

  readonly dirty = this.dirtyState.asReadonly();
  readonly depth = computed(() => this.screens().length);
  readonly label = computed(() => titleOf(this.screens().at(-1)));

  reset(): void {
    this.screens.set([]);
    this.departures = [];
    this.entrance.set(null);
    this.discard();
  }

  discard(): void {
    this.dirtyState.set(false);
  }

  back(): void {
    if (this.dirty()) {
      this.discardRequested.emit(() => this.pop());
    } else {
      this.pop();
    }
  }

  protected push(screen: Screen): void {
    const opener = document.activeElement;
    this.departures.push({
      scrollTop: this.scroller().scrollTop(),
      opener: opener instanceof HTMLElement ? opener : null,
    });
    this.discard();
    this.entrance.set('forward');
    this.screens.update((screens) => [...screens, screen]);
    this.afterRender(() => {
      this.scroller().scrollTo(0);
      this.scroller().focus();
    });
  }

  protected markDirty(): void {
    const { kind } = this.screens().at(-1) ?? {};
    if (kind === 'method-form' || kind === 'institution-form' || kind === 'car-form') {
      this.dirtyState.set(true);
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

  protected carSaved(): void {
    this.fuelingStore.carsSaved();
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

  private pop(): void {
    const departure = this.departures.pop();
    this.discard();
    this.entrance.set('back');
    this.screens.update((screens) => screens.slice(0, -1));
    this.afterRender(() => {
      this.scroller().scrollTo(departure?.scrollTop ?? 0);
      departure?.opener?.focus({ preventScroll: true });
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
