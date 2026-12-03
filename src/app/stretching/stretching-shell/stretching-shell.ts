import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LucideChevronLeft } from '@lucide/angular';
import { catchError, of } from 'rxjs';
import { SettingsSheet } from '../../settings/settings-sheet/settings-sheet';
import { StopwatchBar } from '../stopwatch/stopwatch-bar';
import { StretchingApi } from '../stretching-api';
import { StretchingControlBar } from '../stretching-control-bar/stretching-control-bar';

@Component({
  selector: 'app-stretching-shell',
  imports: [
    RouterLink,
    RouterOutlet,
    LucideChevronLeft,
    SettingsSheet,
    StopwatchBar,
    StretchingControlBar,
  ],
  templateUrl: './stretching-shell.html',
  styleUrl: './stretching-shell.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StretchingShell {
  protected readonly apiVersion = toSignal(
    inject(StretchingApi)
      .version()
      .pipe(catchError(() => of(null))),
    { initialValue: null },
  );
}
