import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CalendarEntry } from '../calendar';
import { FittingEntries } from './fitting-entries';

const ENTRY_SIZE = 50;
const FOOTER_SIZE = 40;
const DAY_SIZE = 260;

@Component({
  imports: [FittingEntries],
  template: `
    <div #fit="fittingEntries" [appFittingEntries]="measured() ? entries() : null">
      @for (entry of entries(); track entry.key) {
        <div class="entry"></div>
      }
      <div class="day-footer"></div>
      <output>{{ fit.count() }}</output>
      <data>{{ fit.end() }}</data>
    </div>
  `,
})
class Host {
  readonly entries = signal<CalendarEntry[]>([]);
  readonly measured = signal(true);
}

describe('FittingEntries', () => {
  async function render() {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(DAY_SIZE);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.classList.contains('entry') ? ENTRY_SIZE : FOOTER_SIZE;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return [...this.parentElement!.querySelectorAll('.entry')].indexOf(this) * ENTRY_SIZE;
    });
    const fixture = TestBed.createComponent(Host);
    const count = () => Number(fixture.nativeElement.querySelector('output').textContent);
    const end = () => Number(fixture.nativeElement.querySelector('data').textContent);
    const show = async (shown: number) => {
      fixture.componentInstance.entries.set(
        Array.from({ length: shown }, (_, index) => ({ key: String(index) }) as CalendarEntry),
      );
      await fixture.whenStable();
    };
    return { fixture, count, end, show };
  }

  afterEach(() => vi.restoreAllMocks());

  it('should show them all when they fit, or leave one place free before the footer', async () => {
    const { count, end, show } = await render();

    await show(4);
    expect(count()).toBe(Infinity);

    await show(100);
    expect(count()).toBe(3);
    expect(end()).toBe(150);
  });

  it('should not limit the expenses when there is nothing to measure', async () => {
    const { fixture, count, show } = await render();
    fixture.componentInstance.measured.set(false);

    await show(100);

    expect(count()).toBe(Infinity);
  });
});
