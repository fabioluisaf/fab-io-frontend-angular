import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LucideChevronLeft } from '@lucide/angular';
import { StopwatchBar } from '../stopwatch/stopwatch-bar';
import { StretchingControlBar } from '../stretching-control-bar/stretching-control-bar';

@Component({
  selector: 'app-stretching-shell',
  imports: [RouterLink, RouterOutlet, LucideChevronLeft, StopwatchBar, StretchingControlBar],
  templateUrl: './stretching-shell.html',
  styleUrl: './stretching-shell.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StretchingShell {}
