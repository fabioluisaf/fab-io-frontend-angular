import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AutoHideScrollbar } from './auto-hide-scrollbar';

@Component({
  imports: [AutoHideScrollbar],
  template: '<div appAutoHideScrollbar></div>',
})
class Host {}

describe('AutoHideScrollbar', () => {
  afterEach(() => vi.useRealTimers());

  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    vi.useFakeTimers();
    const element = fixture.nativeElement.querySelector('div') as HTMLElement;
    const settle = async (ms = 0) => {
      vi.advanceTimersByTime(ms);
      fixture.detectChanges();
    };
    return { element, settle };
  }

  it('should show the scrollbar on hover or scroll and hide it after a while', async () => {
    const { element, settle } = await render();
    expect(element.classList).toContain('auto-hide-scrollbar');
    expect(element.classList).toContain('scrollbar-idle');

    element.dispatchEvent(new Event('pointerenter'));
    await settle();
    expect(element.classList).not.toContain('scrollbar-idle');

    await settle(900);
    expect(element.classList).toContain('scrollbar-idle');

    element.dispatchEvent(new Event('scroll'));
    await settle();
    expect(element.classList).not.toContain('scrollbar-idle');

    await settle(900);
    expect(element.classList).toContain('scrollbar-idle');
  });
  it('should keep the scrollbar while the pointer rests on it', async () => {
    const { element, settle } = await render();
    Object.defineProperty(element, 'clientWidth', { value: 100 });
    const move = (clientX: number) =>
      element.dispatchEvent(new MouseEvent('pointermove', { clientX }));

    element.dispatchEvent(new Event('pointerenter'));
    move(105);
    await settle(5000);
    expect(element.classList).not.toContain('scrollbar-idle');

    move(50);
    await settle(900);
    expect(element.classList).toContain('scrollbar-idle');

    move(105);
    await settle();
    expect(element.classList).not.toContain('scrollbar-idle');

    element.dispatchEvent(new Event('pointerleave'));
    await settle(900);
    expect(element.classList).toContain('scrollbar-idle');
  });
});
