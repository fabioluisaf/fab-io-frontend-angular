import { TestBed } from '@angular/core/testing';
import { Fill } from '../fueling';
import { buildFill } from '../testing/fueling-builder';
import { FillDetail } from './fill-detail';

describe('FillDetail', () => {
  async function render(fill: Fill) {
    const fixture = TestBed.createComponent(FillDetail);
    fixture.componentRef.setInput('fill', fill);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const facts = Object.fromEntries(
      [...element.querySelectorAll('.fact')].map((fact) => [
        fact.querySelector('dt')?.firstChild?.textContent?.trim(),
        fact.querySelector(':scope > dd')?.textContent?.replace(/\s+/g, ' ').trim(),
      ]),
    );

    return { fixture, element, facts };
  }

  it('should show everything about the fill', async () => {
    const { element, facts } = await render(buildFill());

    expect(element.querySelector('.paid')?.textContent).toMatch(/193[.,]84/);
    expect(facts['Km total']).toMatch(/^222[.,]186$/);
    expect(facts['Gasolina']).toMatch(/^24[.,]391 L a R\$\s?6[.,]25$/);
    expect(facts['Álcool']).toMatch(/^10 L a R\$\s?4[.,]14$/);
    expect(facts['Custo por litro']).toMatch(/5[.,]64/);
    expect(facts['Rodou']).toBe('331 km em 12 dias');
    expect(facts['Consumo']).toMatch(/^9[.,]63 km\/L$/);
    expect(facts['Custo por km']).toMatch(/0[.,]59/);
    expect(facts['Álcool no tanque']).toMatch(/^52[.,]1% \(28[.,]1 L\)$/);
    expect(element.querySelector<HTMLElement>('.tank-ethanol')?.style.inlineSize).toBe('52.11%');
  });

  it('should explain the ethanol share beside its name', async () => {
    const { element } = await render(buildFill());
    const info = element.querySelector('.fact:last-child dt app-ethanol-info');

    expect(info?.querySelector('.panel')?.textContent).toMatch(/Sobrou no tanque\s+19[.,]609 L/);
  });

  it('should leave blank what the first fill of a single fuel does not have', async () => {
    const { facts } = await render(
      buildFill({
        ethanolLiters: 0,
        distance: null,
        days: null,
        kmPerLiter: null,
        costPerKm: null,
      }),
    );

    expect([facts['Álcool'], facts['Rodou'], facts['Consumo'], facts['Custo por km']]).toEqual([
      '—',
      '—',
      '—',
      '—',
    ]);
  });

  it('should ask to edit and to delete from the actions menu', async () => {
    const { fixture } = await render(buildFill());
    const edited = vi.fn();
    const deleted = vi.fn();
    fixture.componentInstance.editRequested.subscribe(edited);
    fixture.componentInstance.deleteRequested.subscribe(deleted);
    const menu = fixture.debugElement.query((node) => node.name === 'app-actions-menu');

    menu.triggerEventHandler('editRequested');
    menu.triggerEventHandler('deleteRequested');

    expect(edited).toHaveBeenCalledOnce();
    expect(deleted).toHaveBeenCalledOnce();
  });
});
