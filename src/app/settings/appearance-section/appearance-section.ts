import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  LucideAArrowDown,
  LucideAArrowUp,
  LucideALargeSmall,
  LucideMoon,
  LucideSun,
  LucideSunMoon,
} from '@lucide/angular';
import { FontSize, FontSizeService } from '../../core/font-size';
import { ThemePreference, ThemeService } from '../../core/theme';
import { mediaMatches } from '../../shared/media-matches';
import { RadioList } from '../../shared/radio-list/radio-list';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { WIDE_SCREEN_QUERY } from '../../shared/wide-screen';

export const THEME_OPTIONS: readonly SelectorOption<ThemePreference>[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
];

const FONT_SIZE_OPTIONS: readonly SelectorOption<FontSize>[] = [
  { value: 'small', label: 'Pequena' },
  { value: 'medium', label: 'Média' },
  { value: 'large', label: 'Grande' },
];

@Component({
  selector: 'app-appearance-section',
  imports: [
    LucideAArrowDown,
    LucideAArrowUp,
    LucideALargeSmall,
    LucideMoon,
    LucideSun,
    LucideSunMoon,
    RadioList,
    SegmentedSelector,
  ],
  templateUrl: './appearance-section.html',
  styleUrl: './appearance-section.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppearanceSection {
  protected readonly wide = mediaMatches(WIDE_SCREEN_QUERY);
  protected readonly themes = inject(ThemeService);
  protected readonly fontSizes = inject(FontSizeService);
  protected readonly themeOptions = THEME_OPTIONS;
  protected readonly fontSizeOptions = FONT_SIZE_OPTIONS;
}
