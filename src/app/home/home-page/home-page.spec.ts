import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomePage } from './home-page';

describe('HomePage', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('should link each app from its card', () => {
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();

    const cards = [...fixture.nativeElement.querySelectorAll('a.app-card')] as HTMLAnchorElement[];

    expect(cards.map((card) => card.getAttribute('href'))).toEqual([
      '/gastos',
      '/alongamentos',
      '/abastecimentos',
    ]);
    expect(cards[0].querySelector('.app-name')?.textContent).toBe('Gastos');
    expect(cards[1].querySelector('.app-name')?.textContent).toBe('Alongamentos');
    expect(cards[2].querySelector('.app-name')?.textContent).toBe('Abastecimentos');
  });
});
