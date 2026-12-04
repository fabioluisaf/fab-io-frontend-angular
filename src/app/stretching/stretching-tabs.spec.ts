import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { StretchingTabs, tabOf } from './stretching-tabs';

@Component({ template: '' })
class Blank {}

describe('StretchingTabs', () => {
  it('should know the tab of each url', () => {
    expect(tabOf('/alongamentos/rotinas')).toBe('routines');
    expect(tabOf('/alongamentos/rotinas/abc?x=1')).toBe('routines');
    expect(tabOf('/alongamentos/catalogo')).toBe('catalog');
    expect(tabOf('/alongamentos/rotinasx')).toBeNull();
    expect(tabOf('/gastos')).toBeNull();
  });

  it('should lead each tab back to where it was and its own start when already in it', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'alongamentos/rotinas', component: Blank },
          { path: 'alongamentos/rotinas/:id', component: Blank },
          { path: 'alongamentos/catalogo', component: Blank },
        ]),
      ],
    });
    const tabs = TestBed.inject(StretchingTabs);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/alongamentos/rotinas/abc');
    expect(tabs.link('routines')).toBe('/alongamentos/rotinas');

    await router.navigateByUrl('/alongamentos/catalogo');
    expect(tabs.link('routines')).toBe('/alongamentos/rotinas/abc');
    expect(tabs.link('catalog')).toBe('/alongamentos/catalogo');
  });
});
