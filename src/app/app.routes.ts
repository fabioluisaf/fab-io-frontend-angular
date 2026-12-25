import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { WIDE_SCREEN_QUERY } from './shared/wide-screen';
import type { SettingsPage } from './settings/settings-page/settings-page';

const leaveSettings = (
  page: SettingsPage,
  _route: unknown,
  _state: unknown,
  next: { url: string },
) => page.canLeave(next.url);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Fab.io',
    loadComponent: () => import('./home/home-page/home-page').then((m) => m.HomePage),
  },
  { path: 'metodos-pagamento', redirectTo: 'gastos' },
  { path: 'planejamento', redirectTo: 'gastos/planejamento' },
  { path: 'faturas', redirectTo: 'gastos/faturas' },
  {
    path: 'gastos',
    loadComponent: () => import('./expenses-shell/expenses-shell').then((m) => m.ExpensesShell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Gastos',
        canActivate: [
          () =>
            !matchMedia(WIDE_SCREEN_QUERY).matches ||
            inject(Router).createUrlTree(['/gastos/calendario']),
        ],
        loadComponent: () =>
          import('./expenses/expenses-page/expenses-page').then((m) => m.ExpensesPage),
      },
      {
        path: 'calendario',
        title: 'Calendário',
        loadComponent: () =>
          import('./calendar/calendar-page/calendar-page').then((m) => m.CalendarPage),
      },
      {
        path: 'totais',
        title: 'Totais',
        loadComponent: () => import('./expenses/totals-page/totals-page').then((m) => m.TotalsPage),
      },
      { path: 'planejados', redirectTo: 'planejamento' },
      {
        path: 'planejamento',
        title: 'Recorrentes',
        loadComponent: () =>
          import('./planning/planning-page/planning-page').then((m) => m.PlanningPage),
      },
      {
        path: 'faturas',
        title: 'Faturas',
        loadComponent: () =>
          import('./invoices/invoices-page/invoices-page').then((m) => m.InvoicesPage),
      },
      { path: 'configuracoes', pathMatch: 'full', redirectTo: 'configuracoes/conta' },
      {
        path: 'configuracoes/:tela',
        title: 'Configurações',
        canDeactivate: [leaveSettings],
        loadComponent: () =>
          import('./settings/settings-page/settings-page').then((m) => m.SettingsPage),
      },
    ],
  },
  {
    path: 'alongamentos',
    loadComponent: () =>
      import('./stretching/stretching-shell/stretching-shell').then((m) => m.StretchingShell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'rotinas' },
      {
        path: 'rotinas',
        title: 'Alongamentos',
        loadComponent: () =>
          import('./stretching/routines-page/routines-page').then((m) => m.RoutinesPage),
      },
      {
        path: 'rotinas/:id',
        title: 'Rotina',
        loadComponent: () =>
          import('./stretching/routine-page/routine-page').then((m) => m.RoutinePage),
      },
      {
        path: 'catalogo',
        title: 'Catálogo de alongamentos',
        loadComponent: () =>
          import('./stretching/catalog-page/catalog-page').then((m) => m.CatalogPage),
      },
    ],
  },
  {
    path: 'abastecimentos',
    loadComponent: () =>
      import('./fueling/fueling-shell/fueling-shell').then((m) => m.FuelingShell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Abastecimentos',
        loadComponent: () =>
          import('./fueling/fueling-page/fueling-page').then((m) => m.FuelingPage),
      },
      { path: 'configuracoes', pathMatch: 'full', redirectTo: 'configuracoes/carros' },
      {
        path: 'configuracoes/:tela',
        title: 'Configurações',
        data: { app: 'fueling' },
        canDeactivate: [leaveSettings],
        loadComponent: () =>
          import('./settings/settings-page/settings-page').then((m) => m.SettingsPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
