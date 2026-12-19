import { ChangeDetectionStrategy, Component, computed, inject, model, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import {
  LucideCalendarClock,
  LucideCalendarDays,
  LucideChartColumn,
  LucideChartPie,
  LucideLayoutGrid,
  LucideMenu,
  LucideReceiptText,
  LucideSettings,
} from '@lucide/angular';
import { filter, map } from 'rxjs';
import { InvoiceCards } from '../invoices/invoice-cards';
import { PLANNED_VIEW_LABELS, PlannedView, PlannedViewChoice } from '../planning/planned-view';
import { PlanningAttention } from '../planning/planning-attention';
import { SETTINGS_MENUS, SETTINGS_TITLES, settingsUrl } from '../settings/settings-options';

type SectionId = 'home' | 'calendar' | 'expenses' | 'totals' | 'planning' | 'invoices' | 'settings';

interface Subsection {
  id: string;
  label: string;
  path: string;
  count: number;
  selected: boolean;
  choose?: () => void;
}

interface Section {
  id: SectionId;
  label: string;
  path: string;
  count: number;
  subsections: readonly Subsection[];
}

const PLANNED_VIEWS: readonly PlannedView[] = ['date', 'recurring', 'once'];

@Component({
  selector: 'app-side-navigation',
  imports: [
    LucideCalendarClock,
    LucideCalendarDays,
    LucideChartColumn,
    LucideChartPie,
    LucideLayoutGrid,
    LucideMenu,
    LucideReceiptText,
    LucideSettings,
    RouterLink,
    RouterLinkActive,
  ],
  templateUrl: './side-navigation.html',
  styleUrl: './side-navigation.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.expanded]': 'expanded()',
    '(keydown.escape)': 'openSection.set(null)',
  },
})
export class SideNavigation {
  private readonly router = inject(Router);
  private readonly attention = inject(PlanningAttention);
  private readonly plannedView = inject(PlannedViewChoice);
  private readonly cards = inject(InvoiceCards).selection;

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(({ urlAfterRedirects }) => urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly expanded = model(false);

  protected readonly openSection = signal<SectionId | null>(null);
  protected readonly exactMatch = { exact: true };
  protected readonly prefixMatch = { exact: false };

  private readonly plannedSubsections = computed<Subsection[]>(() => {
    const counts: Record<PlannedView, number> = {
      date: this.attention.total(),
      recurring: this.attention.recurringCount(),
      once: this.attention.onceCount(),
    };
    return PLANNED_VIEWS.map((view) => ({
      id: view,
      label: PLANNED_VIEW_LABELS[view],
      path: '/gastos/planejamento',
      count: counts[view],
      selected: this.plannedView.view() === view,
      choose: () => this.plannedView.change(view),
    }));
  });

  private readonly cardSubsections = computed<Subsection[]>(() => {
    const cards = this.cards.cards();
    return cards.length < 2
      ? []
      : cards.map(({ id, name }) => ({
          id,
          label: name,
          path: '/gastos/faturas',
          count: 0,
          selected: this.cards.cardId() === id,
          choose: () => this.cards.cardId.set(id),
        }));
  });

  private readonly settingsSubsections = computed<Subsection[]>(() =>
    SETTINGS_MENUS.expenses.flat().map((screen) => ({
      id: screen,
      label: SETTINGS_TITLES[screen],
      path: settingsUrl(screen),
      count: 0,
      selected: this.url() === settingsUrl(screen),
    })),
  );

  protected readonly sections = computed<Section[]>(() => [
    { id: 'home', label: 'Voltar ao Fab.io', path: '/', count: 0, subsections: [] },
    {
      id: 'calendar',
      label: 'Calendário',
      path: '/gastos/calendario',
      count: 0,
      subsections: [],
    },
    { id: 'expenses', label: 'Gastos', path: '/gastos', count: 0, subsections: [] },
    { id: 'totals', label: 'Totais', path: '/gastos/totais', count: 0, subsections: [] },
    {
      id: 'planning',
      label: 'Planejamento',
      path: '/gastos/planejamento',
      count: this.attention.total(),
      subsections: this.plannedSubsections(),
    },
    {
      id: 'invoices',
      label: 'Faturas',
      path: '/gastos/faturas',
      count: 0,
      subsections: this.cardSubsections(),
    },
    {
      id: 'settings',
      label: 'Configurações',
      path: '/gastos/configuracoes',
      count: 0,
      subsections: this.settingsSubsections(),
    },
  ]);

  protected toggle(): void {
    this.openSection.set(null);
    this.expanded.update((expanded) => !expanded);
  }

  protected choose(subsection: Subsection): void {
    this.openSection.set(null);
    subsection.choose?.();
  }

  protected onFocusOut(event: FocusEvent): void {
    const item = event.currentTarget as HTMLElement;
    if (!item.contains(event.relatedTarget as Node | null)) {
      this.openSection.set(null);
    }
  }
}
