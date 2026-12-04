import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { statusBarColor } from './status-bar-color';

const color = signal<string | null>(null);

@Component({ template: '' })
class Host {
  constructor() {
    statusBarColor(color);
  }
}

describe('statusBarColor', () => {
  let band: HTMLElement;
  let meta: HTMLMetaElement;

  beforeEach(() => {
    band = document.createElement('div');
    band.className = 'status-bar-band';
    band.style.backgroundColor = 'var(--color-status-bar)';
    document.body.append(band);
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#18151f';
    document.head.append(meta);
    color.set(null);
  });

  afterEach(() => {
    band.remove();
    meta.remove();
    document.documentElement.style.removeProperty('--color-status-bar');
  });

  it('pinta a barra de status com a cor pedida e volta ao padrão ao sair', () => {
    const fixture = TestBed.createComponent(Host);
    const root = document.documentElement;

    color.set('rgb(1, 2, 3)');
    TestBed.tick();

    expect(root.style.getPropertyValue('--color-status-bar')).toBe('rgb(1, 2, 3)');
    expect(root.hasAttribute('data-status-bar-tinted')).toBe(true);
    expect(meta.content).not.toBe('');

    color.set(null);
    TestBed.tick();

    expect(root.style.getPropertyValue('--color-status-bar')).toBe('');
    expect(root.hasAttribute('data-status-bar-tinted')).toBe(false);
    expect(meta.content).toBe('#18151f');

    color.set('rgb(1, 2, 3)');
    TestBed.tick();
    fixture.destroy();

    expect(root.style.getPropertyValue('--color-status-bar')).toBe('');
    expect(meta.content).toBe('#18151f');
  });
});
