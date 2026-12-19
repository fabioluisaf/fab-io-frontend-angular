import { TestBed } from '@angular/core/testing';
import { FontSizeService } from '../../core/font-size';
import { ThemeService } from '../../core/theme';
import { AppearanceSection } from './appearance-section';

describe('AppearanceSection', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  async function render(wide: boolean) {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: wide && query.includes('min-width'),
    }));
    const fixture = TestBed.createComponent(AppearanceSection);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('should choose the theme and the font size from radio lists on wide screens', async () => {
    const { fixture, element } = await render(true);
    const [theme, fontSize] = element.querySelectorAll('fieldset');
    const radios = (group: Element) => [...group.querySelectorAll<HTMLInputElement>('input')];
    const checked = (group: Element) => radios(group).find((radio) => radio.checked)?.value;
    expect(theme.querySelector('legend')?.textContent).toBe('Tema');
    expect(checked(theme)).toBe('system');
    expect(checked(fontSize)).toBe('small');
    expect(
      [...fontSize.querySelectorAll<HTMLElement>('.option')].map(
        (option) => option.dataset['fontSize'],
      ),
    ).toEqual(['small', 'medium', 'large']);
    expect(theme.querySelector('[data-font-size]')).toBeNull();

    radios(theme)[1].click();
    radios(fontSize)[2].click();
    await fixture.whenStable();

    expect(TestBed.inject(ThemeService).preference()).toBe('light');
    expect(TestBed.inject(FontSizeService).size()).toBe('large');
  });

  it('should keep the side by side selectors on narrow screens', async () => {
    const { element } = await render(false);

    expect(element.querySelector('app-radio-list')).toBeNull();
    expect(element.querySelectorAll('app-segmented-selector')).toHaveLength(2);
  });
});
