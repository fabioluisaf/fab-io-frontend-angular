import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AccountSection } from './account-section';

describe('AccountSection', () => {
  let fixture: ComponentFixture<AccountSection>;
  let http: HttpTestingController;
  let element: HTMLElement;
  let writeText: ReturnType<typeof vi.fn>;

  const userId = '11111111-1111-1111-1111-111111111111';

  beforeEach(async () => {
    localStorage.clear();
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    TestBed.configureTestingModule({
      imports: [AccountSection],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AccountSection);
    element = fixture.nativeElement;
    await fixture.whenStable();
    http.expectOne('/api/me').flush({
      dados: {
        id: userId,
        nome: 'Fábio',
        contas: [{ id: userId, nome: 'Fábio', permissao: 'DONO' }],
      },
    });
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  function button(label: string): HTMLButtonElement {
    const found = [...element.querySelectorAll('button')].find(
      (item) => item.textContent?.trim() === label || item.getAttribute('aria-label') === label,
    );
    if (!found) {
      throw new Error(`Botão ${label} não encontrado`);
    }
    return found;
  }

  it('should show the user id and copy it', async () => {
    expect(element.querySelector('.id-value')?.textContent).toBe(userId);

    button('Copiar seu ID').click();
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith(userId));
    await fixture.whenStable();
    expect(element.textContent).toContain('ID copiado.');
  });
});
