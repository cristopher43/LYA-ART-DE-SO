import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';

/** Cambia a false si quieres que aparezca en cada recarga y no solo al entrar. */
export const SPLASH_SOLO_UNA_VEZ_POR_SESION = true;

export const CLAVE_SPLASH_VISTO = 'ali_beauty_splash_visto';
export const DURACION_MS = 2200;
export const DURACION_REDUCIDA_MS = 900;
export const SALIDA_MS = 600;

/**
 * Pantalla de entrada: muestra el logo principal al abrir la web y luego
 * se desvanece para dejar ver la página. Se puede saltar con un toque o Escape.
 */
@Component({
  selector: 'app-pantalla-entrada',
  templateUrl: './pantalla-entrada.html',
  styleUrl: './pantalla-entrada.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cerrar()' },
})
export class PantallaEntrada {
  readonly visible = signal(false);
  readonly saliendo = signal(false);

  private temporizadorSalida?: ReturnType<typeof setTimeout>;
  private temporizadorRetiro?: ReturnType<typeof setTimeout>;
  private overflowPrevio = '';

  constructor() {
    inject(DestroyRef).onDestroy(() => this.limpiar());

    if (this.yaFueVista()) return;
    this.marcarComoVista();

    this.visible.set(true);
    this.overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const espera = this.prefiereMenosMovimiento() ? DURACION_REDUCIDA_MS : DURACION_MS;
    this.temporizadorSalida = setTimeout(() => this.cerrar(), espera);
  }

  cerrar(): void {
    if (!this.visible() || this.saliendo()) return;
    clearTimeout(this.temporizadorSalida);
    this.saliendo.set(true);
    this.temporizadorRetiro = setTimeout(() => {
      this.visible.set(false);
      this.restaurarScroll();
    }, SALIDA_MS);
  }

  private limpiar(): void {
    clearTimeout(this.temporizadorSalida);
    clearTimeout(this.temporizadorRetiro);
    this.restaurarScroll();
  }

  private restaurarScroll(): void {
    document.body.style.overflow = this.overflowPrevio;
  }

  private yaFueVista(): boolean {
    if (!SPLASH_SOLO_UNA_VEZ_POR_SESION) return false;
    try {
      return sessionStorage.getItem(CLAVE_SPLASH_VISTO) === '1';
    } catch {
      return false;
    }
  }

  private marcarComoVista(): void {
    try {
      sessionStorage.setItem(CLAVE_SPLASH_VISTO, '1');
    } catch {
      // Si el navegador bloquea el almacenamiento, simplemente se mostrará de nuevo.
    }
  }

  private prefiereMenosMovimiento(): boolean {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }
}
