import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideAppLocale } from '../../core/locale';
import { ExpensesApi } from '../../expenses/expenses-api';
import { RecurringApi } from '../recurring-api';
import { buildRecurring } from '../testing/recurring-builder';
import { RecurringCard } from './recurring-card';

describe('RecurringCard', () => {
  beforeEach(() => {
    HTMLElement.prototype.hidePopover ??= vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        { provide: RecurringApi, useValue: { listResolved: () => of([]) } },
        { provide: ExpensesApi, useValue: { list: () => of({ items: [] }) } },
      ],
    });
  });

  async function render() {
    const fixture = TestBed.createComponent(RecurringCard);
    fixture.componentRef.setInput('recurring', buildRecurring({ description: 'Fibra' }));
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const labels = (selector: string) =>
      [...element.querySelectorAll(selector)].map((item) => item.textContent?.trim());
    return { fixture, element, labels };
  }

  it('should offer the same actions when swiped and in the menu', async () => {
    const { fixture, element, labels } = await render();
    const requested: string[] = [];
    fixture.componentInstance.editRequested.subscribe(() => requested.push('edit'));
    fixture.componentInstance.copyRequested.subscribe(() => requested.push('copy'));
    fixture.componentInstance.deleteRequested.subscribe(() => requested.push('delete'));

    expect(labels('.swipe-side.start .swipe-action')).toEqual(['Editar', 'Copiar']);
    expect(labels('.swipe-side.end .swipe-action')).toEqual(['Excluir']);
    expect(labels('.menu-item')).toEqual(['Editar', 'Copiar', 'Excluir']);

    element
      .querySelectorAll<HTMLButtonElement>('.swipe-action')
      .forEach((button) => button.click());
    expect(requested).toEqual(['edit', 'copy', 'delete']);

    element.querySelectorAll<HTMLButtonElement>('.menu-item').forEach((button) => button.click());
    expect(requested).toEqual(['edit', 'copy', 'delete', 'edit', 'copy', 'delete']);
  });

  it('should turn the swipe off while linking an old expense', async () => {
    const { fixture, element, labels } = await render();
    const history = element.querySelector<HTMLDetailsElement>('.history')!;
    history.open = true;
    history.dispatchEvent(new Event('toggle'));
    await fixture.whenStable();

    [...element.querySelectorAll('button')]
      .find((button) => button.textContent?.trim() === 'Vincular gasto antigo')!
      .click();
    await fixture.whenStable();

    expect(labels('.swipe-side .swipe-action')).toEqual([]);
    expect(element.querySelector('app-actions-menu')).toBeNull();
    expect(element.querySelector('app-expense-link-picker')).not.toBeNull();
  });
});
