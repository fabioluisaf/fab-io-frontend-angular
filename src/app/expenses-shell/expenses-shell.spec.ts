import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ExpensesShell } from './expenses-shell';

describe('ExpensesShell', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('should lead back to the apps and keep the control bar around the sections', () => {
    const fixture = TestBed.createComponent(ExpensesShell);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('a.apps-link')?.getAttribute('href')).toBe('/');
    expect(element.querySelector('router-outlet')).not.toBeNull();
    expect(element.querySelector('app-control-bar')).not.toBeNull();
  });
});
