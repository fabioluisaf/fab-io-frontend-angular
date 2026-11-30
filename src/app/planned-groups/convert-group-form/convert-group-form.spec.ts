import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideAppLocale } from '../../core/locale';
import { PaymentMethodsApi } from '../../payment-methods/payment-methods-api';
import { RecurringApi } from '../../recurring/recurring-api';
import { ConvertGroupForm } from './convert-group-form';

describe('ConvertGroupForm', () => {
  it('should turn the chosen items into monthly ones and only delete the group when all are used', async () => {
    const createFromGroup = vi.fn(() => of(undefined));
    const institution = { id: 'nu', name: 'Nubank', iconUrl: null, color: null };
    TestBed.configureTestingModule({
      providers: [
        provideAppLocale(),
        { provide: RecurringApi, useValue: { createFromGroup } },
        {
          provide: PaymentMethodsApi,
          useValue: {
            list: () => of([{ id: 'pix', name: 'Pix', paymentType: 'PIX', institution }]),
          },
        },
      ],
    });
    const item = { category: 'Casa', description: null };
    const fixture = TestBed.createComponent(ConvertGroupForm);
    fixture.componentRef.setInput('group', {
      id: 'contas',
      name: 'Contas',
      total: 200,
      items: [
        { ...item, name: 'Luz', amount: 150 },
        { ...item, name: 'Água', amount: 50 },
      ],
    });
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const submit = () => element.querySelector('form')!.dispatchEvent(new Event('submit'));

    submit();
    expect(createFromGroup).toHaveBeenLastCalledWith(
      [
        expect.objectContaining({ name: 'Luz', estimated: true, automatic: false }),
        expect.objectContaining({ name: 'Água', frequency: 'MENSAL', paymentMethodId: 'pix' }),
      ],
      'contas',
    );

    element.querySelector<HTMLInputElement>('.item input')!.click();
    await fixture.whenStable();
    submit();
    expect(createFromGroup).toHaveBeenLastCalledWith(
      [expect.objectContaining({ name: 'Água' })],
      null,
    );
  });
});
