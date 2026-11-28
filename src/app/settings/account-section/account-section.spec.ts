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
  const momId = '22222222-2222-2222-2222-222222222222';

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
    fixture.componentRef.setInput('active', true);
    await fixture.whenStable();
    http.expectOne('/api/me').flush({
      dados: {
        id: userId,
        nome: 'Fábio',
        contas: [{ id: userId, nome: 'Fábio', permissao: 'DONO' }],
      },
    });
    http.expectOne('/api/compartilhamentos').flush({ dados: [] });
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

  async function typeId(value: string): Promise<void> {
    const input = element.querySelector<HTMLInputElement>('input')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('should show the user id and copy it', async () => {
    expect(element.querySelector('.id-value')?.textContent).toBe(userId);
    expect(element.textContent).toContain('Você ainda não compartilha seus gastos com ninguém.');

    button('Copiar seu ID').click();
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith(userId));
    await fixture.whenStable();
    expect(element.textContent).toContain('ID copiado.');
  });

  it('should share with someone by id and the chosen permission', async () => {
    await typeId(` ${momId} `);
    button('Ver e editar').click();
    button('Compartilhar').click();
    await fixture.whenStable();

    const request = http.expectOne(`/api/compartilhamentos/${momId}`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ permissao: 'EDICAO' });
    request.flush({ dados: { usuarioId: momId, nome: 'Mãe', permissao: 'EDICAO' } });
    await fixture.whenStable();

    expect(element.querySelector('.share-name')?.textContent).toBe('Mãe');
    expect(element.querySelector('input')?.value).toBe('');
  });

  it('should explain invalid ids, the own id and unknown people', async () => {
    await typeId('abc');
    button('Compartilhar').click();
    await fixture.whenStable();
    expect(element.querySelector('.field-error')?.textContent).toContain('Cole o ID completo');

    await typeId(userId);
    button('Compartilhar').click();
    await fixture.whenStable();
    expect(element.querySelector('.field-error')?.textContent).toContain('seu próprio ID');

    await typeId(momId);
    button('Compartilhar').click();
    await fixture.whenStable();
    http
      .expectOne(`/api/compartilhamentos/${momId}`)
      .flush(null, { status: 404, statusText: 'Não encontrado' });
    await fixture.whenStable();
    expect(element.querySelector('.field-error')?.textContent).toContain(
      'precisa abrir o app uma vez',
    );
  });
});
