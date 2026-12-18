import { Component, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { stubDialogs } from '../testing/dialog-stub';
import { BottomSheet } from './bottom-sheet';

@Component({
  imports: [BottomSheet],
  template: `
    <app-bottom-sheet label="Totais do mês" (closed)="closed = closed + 1">
      <p class="content">Conteúdo</p>
    </app-bottom-sheet>
  `,
})
class Host {
  readonly sheet = viewChild.required(BottomSheet);
  closed = 0;
}

describe('BottomSheet', () => {
  let fixture: ComponentFixture<Host>;
  let element: HTMLElement;
  let restoreDialogs: () => void;

  beforeEach(async () => {
    restoreDialogs = stubDialogs();
    vi.stubGlobal('innerHeight', 1000);
    fixture = TestBed.createComponent(Host);
    element = fixture.nativeElement;
    await fixture.whenStable();
    fixture.componentInstance.sheet().open();
    await fixture.whenStable();
  });

  afterEach(() => {
    restoreDialogs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function dialog(): HTMLDialogElement {
    return element.querySelector('dialog')!;
  }

  function handle(): HTMLButtonElement {
    return element.querySelector('.sheet-handle')!;
  }

  function pointer(type: string, clientY: number): void {
    const event = new MouseEvent(type, { bubbles: true, clientY, button: 0 });
    Object.assign(event, { pointerId: 1, isPrimary: true });
    handle().dispatchEvent(event);
  }

  async function drag(from: number, to: number, sheetHeight: number): Promise<void> {
    vi.spyOn(dialog(), 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ y: 1000 - sheetHeight, width: 400, height: sheetHeight }),
    );
    pointer('pointerdown', from);
    pointer('pointermove', (from + to) / 2);
    pointer('pointermove', to);
    pointer('pointerup', to);
    await fixture.whenStable();
  }

  it('should start with the focus on the content instead of the handle', () => {
    const body = element.querySelector<HTMLElement>('.sheet-body')!;

    expect(body.hasAttribute('autofocus')).toBe(true);
    expect(body.tabIndex).toBe(-1);
    expect(handle().hasAttribute('autofocus')).toBe(false);
  });

  it('should fade the top of the content only while it is scrolled', async () => {
    const body = element.querySelector<HTMLElement>('.sheet-body')!;
    const scrollTo = async (position: number) => {
      body.scrollTop = position;
      body.dispatchEvent(new Event('scroll'));
      await fixture.whenStable();
    };
    expect(body.classList).not.toContain('scrolled');

    await scrollTo(40);
    expect(body.classList).toContain('scrolled');

    await scrollTo(0);
    expect(body.classList).not.toContain('scrolled');
  });

  it('should show the projected content without a close button and report when it closes', async () => {
    expect(dialog().getAttribute('aria-label')).toBe('Totais do mês');
    expect(element.querySelector('.sheet-body .content')?.textContent).toBe('Conteúdo');
    expect(element.querySelector('.sheet-close')).toBeNull();

    fixture.componentInstance.sheet().close();
    await fixture.whenStable();

    expect(dialog().open).toBe(false);
    expect(fixture.componentInstance.closed).toBe(1);
  });

  it('should only close on clicks that land outside the sheet', () => {
    vi.spyOn(dialog(), 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 400, width: 400, height: 600 }),
    );
    const click = (down: [number, number], up: [number, number]) => {
      const [downX, downY] = down;
      const [upX, upY] = up;
      dialog().dispatchEvent(
        new MouseEvent('pointerdown', { bubbles: true, clientX: downX, clientY: downY }),
      );
      dialog().dispatchEvent(
        new MouseEvent('click', { bubbles: true, clientX: upX, clientY: upY }),
      );
    };

    click([200, 500], [200, 500]);
    expect(dialog().open).toBe(true);

    click([200, 500], [200, 100]);
    expect(dialog().open).toBe(true);

    click([200, 100], [200, 500]);
    expect(dialog().open).toBe(true);

    click([200, 100], [200, 100]);
    expect(dialog().open).toBe(false);
  });

  it('should toggle between the standard and full height when the handle is clicked', async () => {
    expect(handle().getAttribute('aria-label')).toBe('Expandir painel');

    handle().click();
    await fixture.whenStable();

    expect(dialog().classList).toContain('expanded');
    expect(handle().getAttribute('aria-expanded')).toBe('true');
    expect(handle().getAttribute('aria-label')).toBe('Reduzir painel');
  });

  it('should follow the finger while dragging and snap to the nearest height', async () => {
    vi.spyOn(dialog(), 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ y: 400, width: 400, height: 600 }),
    );
    pointer('pointerdown', 410);
    pointer('pointermove', 310);
    await fixture.whenStable();

    expect(dialog().style.blockSize).toBe('700px');
    expect(dialog().classList).toContain('dragging');

    pointer('pointermove', 60);
    pointer('pointerup', 60);
    handle().click();
    await fixture.whenStable();

    expect(dialog().classList).toContain('expanded');
    expect(dialog().classList).not.toContain('dragging');
    expect(dialog().style.blockSize).toBe('');

    await drag(40, 300, 976);
    expect(dialog().classList).not.toContain('expanded');
    expect(dialog().open).toBe(true);
  });

  it('should close when dragged down far enough', async () => {
    await drag(410, 800, 600);

    expect(dialog().open).toBe(false);
    expect(fixture.componentInstance.closed).toBe(1);
  });

  function body(): HTMLElement {
    return element.querySelector('.sheet-body')!;
  }

  function scrollBody(scrollTop: number): void {
    Object.defineProperty(body(), 'scrollHeight', { configurable: true, value: 2000 });
    Object.defineProperty(body(), 'clientHeight', { configurable: true, value: 500 });
    body().scrollTop = scrollTop;
  }

  function touch(type: string, clientY: number, fingers = 1): Event {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const touches = type === 'touchend' ? [] : Array.from({ length: fingers }, () => ({ clientX: 0, clientY }));
    Object.assign(event, { touches });
    body().querySelector('.content')!.dispatchEvent(event);
    return event;
  }

  async function swipeBody(from: number, to: number, sheetHeight = 600): Promise<Event> {
    vi.spyOn(dialog(), 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ y: 1000 - sheetHeight, width: 400, height: sheetHeight }),
    );
    touch('touchstart', from);
    const move = touch('touchmove', (from + to) / 2);
    touch('touchmove', to);
    touch('touchend', to);
    await fixture.whenStable();
    return move;
  }

  it('should drag the sheet down from the content when it is scrolled to the top', async () => {
    scrollBody(0);

    const move = await swipeBody(300, 700);

    expect(move.defaultPrevented).toBe(true);
    expect(dialog().open).toBe(false);
  });

  it('should drag the sheet up from the content when it is scrolled to the bottom', async () => {
    scrollBody(1500);

    await swipeBody(700, 300);

    expect(dialog().classList).toContain('expanded');
  });

  it('should leave the content scrolling while it has room in that direction', async () => {
    scrollBody(200);

    const down = await swipeBody(300, 700);
    const up = await swipeBody(700, 300);

    expect(down.defaultPrevented).toBe(false);
    expect(up.defaultPrevented).toBe(false);
    expect(dialog().open).toBe(true);
    expect(dialog().classList).not.toContain('expanded');
  });

  it('should keep scrolling when a scroll reaches the top in the middle of the gesture', async () => {
    scrollBody(20);
    touch('touchstart', 300);
    touch('touchmove', 320);
    body().scrollTop = 0;
    const pastTop = touch('touchmove', 700);
    touch('touchend', 700);
    await fixture.whenStable();

    expect(pastTop.defaultPrevented).toBe(false);
    expect(dialog().open).toBe(true);

    const nextGesture = await swipeBody(300, 700);

    expect(nextGesture.defaultPrevented).toBe(true);
    expect(dialog().open).toBe(false);
  });

  it('should not take over gestures with more than one finger', async () => {
    scrollBody(0);
    touch('touchstart', 300, 2);
    const move = touch('touchmove', 700, 2);
    touch('touchend', 700);
    await fixture.whenStable();

    expect(move.defaultPrevented).toBe(false);
    expect(dialog().open).toBe(true);
  });

  it('should expand to the top when the content is tapped, but not on its controls', async () => {
    element.querySelector<HTMLElement>('.content')?.click();
    await fixture.whenStable();
    expect(dialog().classList).toContain('expanded');

    handle().click();
    await fixture.whenStable();
    expect(dialog().classList).not.toContain('expanded');
  });
});
