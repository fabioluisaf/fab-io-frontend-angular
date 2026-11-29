import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { onChange } from './on-change';

describe('onChange', () => {
  it('should react only to changes, without tracking what the reaction reads', () => {
    const source = signal(1);
    const other = signal('a');
    const react = vi.fn(() => void other());
    TestBed.runInInjectionContext(() => onChange(source, react));

    TestBed.tick();
    expect(react).not.toHaveBeenCalled();

    source.set(2);
    TestBed.tick();
    expect(react).toHaveBeenCalledExactlyOnceWith(2);

    other.set('b');
    TestBed.tick();
    expect(react).toHaveBeenCalledTimes(1);
  });
});
