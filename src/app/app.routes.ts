import { Routes } from '@angular/router';

const loadExpensesPage = () =>
  import('./expenses/expenses-page/expenses-page').then((m) => m.ExpensesPage);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'gastos' },
  { path: 'metodos-pagamento', redirectTo: 'gastos' },
  {
    path: 'gastos',
    title: 'Gastos realizados',
    data: { kind: 'realized' },
    loadComponent: loadExpensesPage,
  },
  {
    path: 'gastos/planejados',
    title: 'Gastos planejados',
    data: { kind: 'planned' },
    loadComponent: loadExpensesPage,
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
