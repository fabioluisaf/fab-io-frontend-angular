import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { LucideHouse, LucideReceipt, LucideSettings } from '@lucide/angular';
import { NavigationSection } from './navigation-section';
import { SideNavigation } from './side-navigation';

describe('SideNavigation', () => {
  const chosen = vi.fn();
  const opened = vi.fn();
  const sections: NavigationSection[] = [
    {
      id: 'invoices',
      label: 'Faturas',
      icon: LucideReceipt,
      path: '/gastos/faturas',
      count: 3,
      subsections: [
        { id: 'cometa', label: 'Cartão Cometa', path: '/gastos/faturas', selected: true },
        {
          id: 'girassol',
          label: 'Cartão Girassol',
          path: '/gastos/faturas',
          selected: false,
          choose: chosen,
        },
      ],
    },
    {
      id: 'settings',
      label: 'Configurações',
      icon: LucideSettings,
      path: '/gastos/configuracoes',
      bottom: true,
      subsections: [
        { id: 'account', label: 'Conta', path: '/gastos/configuracoes/conta' },
        { id: 'about', label: 'Sobre', path: '/gastos/configuracoes/sobre' },
      ],
    },
    { id: 'sheet', label: 'Ajustes', icon: LucideSettings, bottom: true, choose: opened },
    {
      id: 'home',
      label: 'Voltar ao Fab.io',
      icon: LucideHouse,
      path: '/',
      exact: true,
      bottom: true,
    },
  ];

  beforeEach(() => {
    chosen.mockClear();
    opened.mockClear();
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
  });

  async function render(expanded = false, url = '/gastos/faturas') {
    await TestBed.inject(Router).navigateByUrl(url);
    const fixture = TestBed.createComponent(SideNavigation);
    fixture.componentRef.setInput('sections', sections);
    fixture.componentRef.setInput('expanded', expanded);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const items = () => [...element.querySelectorAll<HTMLElement>('.section')];
    const labels = (root: Element) =>
      [...root.querySelectorAll('.subsection-label')].map(({ textContent }) => textContent);
    const dispatch = async (target: Element, event: Event) => {
      target.dispatchEvent(event);
      await fixture.whenStable();
    };
    return { fixture, element, items, labels, dispatch };
  }

  it('should show only the icons while collapsed', async () => {
    const { element, items } = await render();

    expect(element.querySelectorAll('.label, .submenu')).toHaveLength(0);
    expect(
      items().map((item) => item.querySelector('.control')!.getAttribute('aria-label')),
    ).toEqual(['Faturas, 3 para resolver', 'Configurações', 'Ajustes', 'Voltar ao Fab.io']);
    expect(element.querySelectorAll('.control .icon path, .control .icon rect')).not.toHaveLength(
      0,
    );
    expect(items()[3].querySelector('a')?.getAttribute('href')).toBe('/');
    expect(element.querySelector('.toggle')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('should keep the bottom sections at the foot, opening upward', async () => {
    const { items } = await render();

    expect(items().map((item) => item.classList.contains('footer'))).toEqual([
      false,
      true,
      false,
      false,
    ]);
    expect(items().map((item) => item.classList.contains('upward'))).toEqual([
      false,
      true,
      true,
      true,
    ]);
  });

  it('should mark the section of the current page', async () => {
    const { items } = await render(false, '/gastos/faturas?cartao=1');
    const controls = items().map((item) => item.querySelector('.control')!);

    expect(controls.map((control) => control.classList.contains('active'))).toEqual([
      true,
      false,
      false,
      false,
    ]);
    expect(controls[0].getAttribute('aria-current')).toBe('page');
  });

  it('should show the title and the subsections of the hovered section', async () => {
    const { element, items, labels, dispatch } = await render();
    const [invoices, , sheet] = items();

    await dispatch(invoices, new MouseEvent('mouseenter'));
    expect(invoices.querySelector('.submenu-title')?.textContent).toBe('Faturas');
    expect(labels(invoices)).toEqual(['Cartão Cometa', 'Cartão Girassol']);

    await dispatch(invoices, new MouseEvent('mouseleave'));
    await dispatch(sheet, new MouseEvent('mouseenter'));
    expect(invoices.querySelector('.submenu')).toBeNull();
    expect(sheet.querySelector('.submenu')?.textContent?.trim()).toBe('Ajustes');

    await dispatch(element, new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(element.querySelector('.submenu')).toBeNull();
  });

  it('should open the submenu by keyboard focus and close it when the focus leaves', async () => {
    const { element, items, dispatch } = await render();
    const invoices = items()[0];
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
    const { element, items, labels } = await render(true);

    expect([...element.querySelectorAll('.label')].map(({ textContent }) => textContent)).toEqual([
      'Faturas',
      'Configurações',
      'Ajustes',
      'Voltar ao Fab.io',
    ]);
    expect(element.querySelector('.submenu-title')).toBeNull();
    expect(labels(items()[0])).toEqual(['Cartão Cometa', 'Cartão Girassol']);
    expect(items()[0].querySelector('.subsection.active')?.textContent).toContain('Cartão Cometa');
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

  it('should go to the chosen subsection and tell who asked', async () => {
    const { fixture, items } = await render(true, '/');

    items()[0].querySelectorAll<HTMLElement>('.subsection')[1].click();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/gastos/faturas');
    expect(chosen).toHaveBeenCalledOnce();
  });

  it('should mark the subsection of the current page', async () => {
    const { fixture, items } = await render(true);
    const settings = items()[1];

    settings.querySelectorAll<HTMLElement>('.subsection')[1].click();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/gastos/configuracoes/sobre');
    expect(settings.querySelector('.control')?.classList).toContain('active');
    expect(settings.querySelector('.subsection.active')?.textContent).toContain('Sobre');
  });

  it('should run the action of a section without a page', async () => {
    const { fixture, items } = await render();
    const control = items()[2].querySelector<HTMLButtonElement>('button.control')!;

    control.click();
    await fixture.whenStable();

    expect(opened).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).url).toBe('/gastos/faturas');
  });
});
