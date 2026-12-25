import { TestBed } from '@angular/core/testing';
import { buildFill } from '../testing/fueling-builder';
import { FillsTable } from './fills-table';

describe('FillsTable', () => {
  const fills = [buildFill(), buildFill({ id: 'a0', distance: null, kmPerLiter: null })];

  async function render() {
    const fixture = TestBed.createComponent(FillsTable);
    fixture.componentRef.setInput('fills', fills);
    fixture.componentRef.setInput('selectedId', 'a1');
    const selected = vi.fn();
    fixture.componentInstance.selected.subscribe(selected);
    await fixture.whenStable();
    const rows = [...(fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr')];
    const cells = (row: Element) =>
      [...row.querySelectorAll('th, td')].map(({ textContent }) => textContent?.trim());

    return { fixture, rows, cells, selected };
  }

  it('should show only the main numbers of each fill', async () => {
    const { rows, cells } = await render();

    expect(cells(rows[0]).slice(1)).toEqual([
      '331 km',
      expect.stringMatching(/^34[.,]4 L$/),
      expect.stringMatching(/193[.,]84/),
      expect.stringMatching(/^9[.,]6$/),
    ]);
    expect(cells(rows[1]).filter((text) => text === '—')).toHaveLength(2);
  });

  it('should mark the selected fill and ask for another', async () => {
    const { fixture, rows, selected } = await render();
    const buttons = rows.map((row) => row.querySelector<HTMLButtonElement>('.row-button')!);

    expect(rows.map((row) => row.classList.contains('selected'))).toEqual([true, false]);
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false']);

    buttons[1].click();
    await fixture.whenStable();

    expect(selected).toHaveBeenCalledWith(fills[1]);
  });
});
