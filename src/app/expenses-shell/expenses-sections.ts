import { computed, inject, Signal } from '@angular/core';
import {
  LucideCalendarDays,
  LucideChartPie,
  LucideHouse,
  LucideReceipt,
  LucideRotateCw,
  LucideSettings,
} from '@lucide/angular';
import { InvoiceCards } from '../invoices/invoice-cards';
import { PlanningAttention } from '../planning/planning-attention';
import { SETTINGS_ROOTS, settingsSubsections } from '../settings/settings-options';
import { NavigationSection } from '../side-navigation/navigation-section';

export function expensesSections(): Signal<readonly NavigationSection[]> {
  const attention = inject(PlanningAttention);
  const cards = inject(InvoiceCards).selection;

  const settings = settingsSubsections('expenses');

  return computed(() => [
    {
      id: 'calendar',
      label: 'Calendário',
      icon: LucideCalendarDays,
      path: '/gastos/calendario',
      count: attention.total(),
    },
    { id: 'totals', label: 'Totais', icon: LucideChartPie, path: '/gastos/totais' },
    { id: 'planning', label: 'Recorrentes', icon: LucideRotateCw, path: '/gastos/planejamento' },
    {
      id: 'invoices',
      label: 'Faturas',
      icon: LucideReceipt,
      path: '/gastos/faturas',
      subsections:
        cards.cards().length < 2
          ? []
          : cards.cards().map(({ id, name }) => ({
              id,
              label: name,
              path: '/gastos/faturas',
              selected: cards.cardId() === id,
              choose: () => cards.cardId.set(id),
            })),
    },
    {
      id: 'settings',
      label: 'Configurações',
      icon: LucideSettings,
      path: SETTINGS_ROOTS.expenses,
      bottom: true,
      subsections: settings,
    },
    {
      id: 'home',
      label: 'Voltar ao Fab.io',
      icon: LucideHouse,
      path: '/',
      exact: true,
      bottom: true,
    },
  ]);
}
