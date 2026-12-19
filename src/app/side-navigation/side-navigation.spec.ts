import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { InvoiceCards } from '../invoices/invoice-cards';
import { PlannedViewChoice } from '../planning/planned-view';
import { PlanningAttention } from '../planning/planning-attention';
import { SideNavigation } from './side-navigation';

describe('SideNavigation', () => {
  const cardId = signal<string | null>('cometa');

  beforeEach(() => {
    localStorage.clear();
    cardId.set('cometa');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        {
          provide: PlanningAttention,
          useValue: { total: signal(3), recurringCount: signal(2), onceCount: signal(1) },
        },
        {
          provide: InvoiceCards,
          useValue: {
            selection: {
              cards: signal([
                { id: 'cometa', name: 'Cartão Cometa' },
                { id: 'girassol', name: 'Cartão Girassol' },
              ]),
              cardId,
            },
          },
        },
      ],
    });
  });

  afterEach(() => localStorage.clear());

  async function render(expanded = false) {
    const fixture = TestBed.createComponent(SideNavigation);
    fixture.componentRef.setInput('expanded', expanded);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const sections = () => [...element.querySelectorAll<HTMLElement>('.section')];
    const labels = (root: Element) =>
      [...root.querySelectorAll('.subsection-label')].map(({ textContent }) => textContent);
    const dispatch = async (target: Element, event: Event) => {
      target.dispatchEvent(event);
      await fixture.whenStable();
    };
    return { fixture, element, sections, labels, dispatch };
  }

  it('should show only the icons while collapsed', async () => {
    const { element, sections } = await render();

    expect(element.querySelectorAll('.label, .submenu')).toHaveLength(0);
    expect(
      sections().map((section) => section.querySelector('.control')!.getAttribute('aria-label')),
    ).toEqual([
      'Voltar ao Fab.io',
      'Calendário',
      'Gastos',
      'Totais',
      'Planejamento, 3 para resolver',
      'Faturas',
      'Configurações',
    ]);
    expect(sections()[0].querySelector('a')?.getAttribute('href')).toBe('/');
    expect(element.querySelector('.toggle')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('should show the title and the subsections of the hovered section', async () => {
    const { element, sections, labels, dispatch } = await render();
    const [, , expenses, , planning] = sections();

    await dispatch(planning, new MouseEvent('mouseenter'));
    expect(planning.querySelector('.submenu-title')?.textContent).toBe('Planejamento');
    expect(labels(planning)).toEqual(['Por data', 'Recorrentes', 'Uma vez']);

    await dispatch(planning, new MouseEvent('mouseleave'));
    await dispatch(expenses, new MouseEvent('mouseenter'));
    expect(planning.querySelector('.submenu')).toBeNull();
    expect(expenses.querySelector('.submenu')?.textContent?.trim()).toBe('Gastos');

    await dispatch(element, new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(element.querySelector('.submenu')).toBeNull();
  });

  it('should open the submenu by keyboard focus and close it when the focus leaves', async () => {
    const { element, sections, dispatch } = await render();
    const invoices = sections()[5];
    const control = invoices.querySelector('.control')!;

    await dispatch(control, new FocusEvent('focusin', { bubbles: true }));
    const subsection = invoices.querySelector('.subsection')!;
    await dispatch(
      control,
      new FocusEvent('focusout', { bubbles: true, relatedTarget: subsection }),
    );
    expect(element.querySelector('.submenu')).not.toBeNull();

    await dispatch(subsection, new FocusEvent('focusout', { bubbles: true }));
    expect(element.querySelector('.submenu')).toBeNull();
  });

  it('should show the names and every subsection while expanded', async () => {
    const { element, sections, labels } = await render(true);

    expect([...element.querySelectorAll('.label')].map(({ textContent }) => textContent)).toEqual([
      'Voltar ao Fab.io',
      'Calendário',
      'Gastos',
      'Totais',
      'Planejamento',
      'Faturas',
      'Configurações',
    ]);
    expect(element.querySelector('.submenu-title')).toBeNull();
    expect(labels(sections()[5])).toEqual(['Cartão Cometa', 'Cartão Girassol']);
    expect(labels(sections()[6])).toContain('Métodos de pagamento');
  });

  it('should ask to expand from the menu button', async () => {
    const { fixture, element } = await render();
    const changed = vi.fn();
    fixture.componentInstance.expanded.subscribe(changed);

    element.querySelector<HTMLButtonElement>('.toggle')!.click();
    await fixture.whenStable();

    expect(changed).toHaveBeenCalledWith(true);
    expect(element.querySelector('.toggle')?.getAttribute('aria-label')).toBe('Recolher menu');
  });

  it('should go to the chosen subsection and mark it', async () => {
    const { fixture, sections } = await render(true);
    const [, , , , planning, invoices] = sections();

    planning.querySelectorAll<HTMLElement>('.subsection')[1].click();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/gastos/planejamento');
    expect(TestBed.inject(PlannedViewChoice).view()).toBe('recurring');
    expect(planning.querySelector('.subsection.active')?.textContent).toContain('Recorrentes');
    expect(invoices.querySelector('.subsection.active')).toBeNull();

    invoices.querySelectorAll<HTMLElement>('.subsection')[1].click();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/gastos/faturas');
    expect(cardId()).toBe('girassol');
  });

  it('should open the settings as pages and mark the current one', async () => {
    const { fixture, sections } = await render(true);
    const settings = sections()[6];

    expect(settings.querySelector('.control')?.getAttribute('href')).toBe('/gastos/configuracoes');

    settings.querySelectorAll<HTMLElement>('.subsection')[2].click();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/gastos/configuracoes/metodos-pagamento');
    expect(settings.querySelector('.subsection.active')?.textContent).toContain(
      'Métodos de pagamento',
    );
  });
});
