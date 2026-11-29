import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable } from '@angular/core';
import { mediaMatches } from '../shared/media-matches';
import { storedChoice } from './stored-choice';

export type ThemePreference = 'system' | 'light' | 'dark';
export type Theme = Exclude<ThemePreference, 'system'>;

export const THEME_STORAGE_KEY = 'tema';
const LIGHT_SCHEME_QUERY = '(prefers-color-scheme: light)';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly systemPrefersLight = mediaMatches(LIGHT_SCHEME_QUERY);
  private readonly choice = storedChoice<ThemePreference>(
    THEME_STORAGE_KEY,
    ['system', 'light', 'dark'],
    'system',
  );

  readonly preference = this.choice.value;
  readonly theme = computed<Theme>(() => {
    const preference = this.preference();
    if (preference !== 'system') {
      return preference;
    }
    return this.systemPrefersLight() ? 'light' : 'dark';
  });

  constructor() {
    effect(() => (this.document.documentElement.dataset['theme'] = this.theme()));
  }

  setPreference(preference: ThemePreference): void {
    this.choice.set(preference);
  }
}
