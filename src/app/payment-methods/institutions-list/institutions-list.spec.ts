import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { stubDialogs } from '../../shared/testing/dialog-stub';
import { Institution } from '../institution';
import { InstitutionsApi } from '../institutions-api';
import { InstitutionsList } from './institutions-list';

describe('InstitutionsList', () => {
  const institutions: Institution[] = [
    { id: 'nu', name: 'Nubank', iconUrl: null, color: '#820AD1' },
    { id: 'cx', name: 'caixa', iconUrl: null, color: null },
  ];
  let restoreDialogs: () => void;
  let remove: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    restoreDialogs = stubDialogs();
    remove = vi.fn(() => of(undefined));
    TestBed.configureTestingModule({
      providers: [
        { provide: InstitutionsApi, useValue: { list: () => of(institutions), delete: remove } },
      ],
    });
  });

  afterEach(() => restoreDialogs());

  async function render() {
    const fixture = TestBed.createComponent(InstitutionsList);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element };
  }

  it('should list the institutions and ask to edit the chosen one', async () => {
    const { fixture, element } = await render();
    const edited = vi.fn();
    fixture.componentInstance.editRequested.subscribe(edited);
    const names = [...element.querySelectorAll<HTMLButtonElement>('.name')];

    expect(names.map((name) => name.textContent?.trim())).toEqual(['Nubank', 'caixa']);
    expect(element.querySelectorAll('.avatar')[1].textContent?.trim()).toBe('C');

    names[1].click();
    expect(edited).toHaveBeenCalledWith(institutions[1]);
  });

  it('should explain why an institution in use cannot be deleted', async () => {
    remove.mockReturnValue(throwError(() => new Error('em uso')));
    const { fixture, element } = await render();

    fixture.componentInstance['confirmDelete'](institutions[0]);
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('dialog .danger')!.click();
    await fixture.whenStable();

    expect(remove).toHaveBeenCalledWith(institutions[0]);
    expect(element.querySelector('dialog')?.open).toBe(true);
    expect(element.querySelector('dialog')?.textContent).toContain('não podem ser excluídas');
  });
});
