import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'gastos' },
  { path: 'metodos-pagamento', redirectTo: 'gastos' },
  { path: 'gastos/planejados', redirectTo: '/planejamento' },
  {
    path: 'gastos',
    title: 'Gastos',
    loadComponent: () =>
      import('./expenses/expenses-page/expenses-page').then((m) => m.ExpensesPage),
  },
  {
    path: 'planejamento',
    title: 'Planejamento',
    loadComponent: () =>
      import('./planning/planning-page/planning-page').then((m) => m.PlanningPage),
  },
  {
    path: 'faturas',
    title: 'Faturas',
    loadComponent: () =>
      import('./invoices/invoices-page/invoices-page').then((m) => m.InvoicesPage),
  },
];
