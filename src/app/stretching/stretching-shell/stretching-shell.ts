import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LucideChevronLeft } from '@lucide/angular';
import {
  SegmentedSelector,
  SelectorOption,
} from '../../shared/segmented-selector/segmented-selector';
import { StopwatchBar } from '../stopwatch/stopwatch-bar';

@Component({
  selector: 'app-stretching-shell',
  imports: [RouterLink, RouterOutlet, LucideChevronLeft, SegmentedSelector, StopwatchBar],
  templateUrl: './stretching-shell.html',
  styleUrl: './stretching-shell.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StretchingShell {
  protected readonly sections: readonly SelectorOption[] = [
    { value: 'rotinas', label: 'Rotinas', link: '/alongamentos/rotinas' },
    { value: 'catalogo', label: 'Catálogo', link: '/alongamentos/catalogo' },
  ];
}
