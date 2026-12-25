import { TestBed } from '@angular/core/testing';
import { Fill } from '../fueling';
import { buildFill } from '../testing/fueling-builder';
import { FillCard } from './fill-card';

describe('FillCard', () => {
  async function render(fill: Fill) {
    const fixture = TestBed.createComponent(FillCard);
    fixture.componentRef.setInput('fill', fill);
    const opened = vi.fn();
    fixture.componentInstance.opened.subscribe(opened);
    await fixture.whenStable();
    const card = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.card')!;
    const text = (selector: string) =>
      card.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();

    return { card, text, opened };
  }

  it('should sum the fill up in one line and open the details', async () => {
    const { card, text, opened } = await render(buildFill());

    expect(text('.facts')).toMatch(/^331 km · 34[.,]4 L · 9[.,]6 km\/L$/);
    expect(text('.paid')).toMatch(/193[.,]84/);

    card.click();

    expect(opened).toHaveBeenCalledOnce();
  });

  it('should show only the liters of the first fill', async () => {
    const { text } = await render(buildFill({ distance: null, kmPerLiter: null }));

    expect(text('.facts')).toMatch(/^34[.,]4 L$/);
  });
});
