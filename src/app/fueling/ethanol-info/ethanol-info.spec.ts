import { TestBed } from '@angular/core/testing';
import { buildFill } from '../testing/fueling-builder';
import { EthanolInfo } from './ethanol-info';

describe('EthanolInfo', () => {
  async function render() {
    const fixture = TestBed.createComponent(EthanolInfo);
    fixture.componentRef.setInput('fill', buildFill());
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const text = (node: Element | null | undefined) =>
      node?.textContent?.replace(/\s+/g, ' ').trim();

    return { fixture, element, text };
  }

  it('should offer the explanation from an info button tied to its panel', async () => {
    const { element } = await render();
    const button = element.querySelector('.info')!;
    const panel = element.querySelector('.panel')!;

    expect(button.getAttribute('aria-label')).toBe('Como a porcentagem de álcool foi calculada');
    expect(button.getAttribute('popovertarget')).toBe(panel.id);
    expect(panel.hasAttribute('popover')).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('should show each value used to reach the percentage', async () => {
    const { element, text } = await render();
    const steps = [...element.querySelectorAll('.step')].map((step) => [
      text(step.querySelector('dt')),
      text(step.querySelector('dd')),
    ]);

    expect(text(element.querySelector('.panel-title'))).toMatch(/^Como chega em 52[.,]1% /);
    expect(steps).toEqual([
      [
        expect.stringMatching(/^Sobrou no tanque 19[.,]609 L com 52[.,]69% de álcool$/),
        expect.stringMatching(/^10[.,]333 L$/),
      ],
      ['Álcool abastecido', expect.stringMatching(/^10[.,]000 L$/)],
      [
        expect.stringMatching(/^Álcool da gasolina 24[.,]391 L com 32% de álcool$/),
        expect.stringMatching(/^7[.,]805 L$/),
      ],
      ['Álcool no tanque', expect.stringMatching(/^28[.,]138 L$/)],
      [
        expect.stringMatching(/^Do tanque cheio 28[.,]138 L ÷ 54 L$/),
        expect.stringMatching(/^52[.,]11%$/),
      ],
    ]);
  });

  it('should tell when the panel is open', async () => {
    const { fixture, element } = await render();

    element
      .querySelector('.panel')!
      .dispatchEvent(Object.assign(new Event('toggle'), { newState: 'open' }));
    await fixture.whenStable();

    expect(element.querySelector('.info')?.getAttribute('aria-expanded')).toBe('true');
    expect(element.classList).toContain('open');
  });
});
