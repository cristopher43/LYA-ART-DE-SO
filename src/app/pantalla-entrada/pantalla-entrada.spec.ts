import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLAVE_SPLASH_VISTO,
  DURACION_MS,
  PantallaEntrada,
  SALIDA_MS,
} from './pantalla-entrada';

describe('PantallaEntrada', () => {
  beforeEach(() => {
    sessionStorage.removeItem(CLAVE_SPLASH_VISTO);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra el logo principal al entrar y lo retira después', () => {
    const fixture = TestBed.createComponent(PantallaEntrada);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('img[src="/brand/logo-main.png"]')).toBeTruthy();

    vi.advanceTimersByTime(DURACION_MS + SALIDA_MS + 50);
    fixture.detectChanges();
    expect(el.querySelector('.splash')).toBeNull();
    expect(document.body.style.overflow).not.toBe('hidden');
  });

  it('no se repite dentro de la misma sesión', () => {
    TestBed.createComponent(PantallaEntrada).detectChanges();
    const segunda = TestBed.createComponent(PantallaEntrada);
    segunda.detectChanges();
    expect((segunda.nativeElement as HTMLElement).querySelector('.splash')).toBeNull();
  });

  it('se puede saltar con un toque', () => {
    const fixture = TestBed.createComponent(PantallaEntrada);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('.splash') as HTMLElement).click();
    vi.advanceTimersByTime(SALIDA_MS + 50);
    fixture.detectChanges();
    expect(el.querySelector('.splash')).toBeNull();
  });
});
