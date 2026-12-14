import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  inject,
} from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { BarraNavegacion } from './barra-navegacion/barra-navegacion';
import { BotonWhatsapp } from './boton-whatsapp/boton-whatsapp';
import { PantallaEntrada } from './pantalla-entrada/pantalla-entrada';
import { PiePagina } from './pie-pagina/pie-pagina';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, BarraNavegacion, PiePagina, BotonWhatsapp, PantallaEntrada],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements AfterViewInit, OnDestroy {
  readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);

  private observer?: IntersectionObserver;
  private mutation?: MutationObserver;
  private main?: HTMLElement;
  private adminBackGuard = false;
  private readonly onPopState = () => {
    if (!this.adminBackGuard || !this.router.url.startsWith('/admin')) return;
    this.zone.run(() => {
      this.adminBackGuard = false;
      void this.router.navigateByUrl('/', { replaceUrl: true });
    });
  };

  constructor() {
    this.router.events.pipe(filter((evento) => evento instanceof NavigationEnd)).subscribe((evento) => {
      const enAdmin = (evento as NavigationEnd).urlAfterRedirects.startsWith('/admin');
      if (enAdmin && !this.adminBackGuard) {
        this.adminBackGuard = true;
        history.pushState({ adminBackGuard: true }, '', this.router.url);
      } else if (!enAdmin) {
        this.adminBackGuard = false;
      }
    });
    window.addEventListener('popstate', this.onPopState);
  }

  ngAfterViewInit(): void {
    this.main = this.host.nativeElement.querySelector('main') ?? undefined;
    if (!this.main) return;

    const sinMovimiento =
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!sinMovimiento) {
      this.observer = new IntersectionObserver(
        (entradas, obs) => {
          for (const entrada of entradas) {
            if (!entrada.isIntersecting) continue;
            entrada.target.classList.add('is-revealed');
            obs.unobserve(entrada.target);
          }
        },
        { threshold: 0.08, rootMargin: '0px 0px -48px 0px' }
      );
    }

    const preparar = () => {
      const secciones = this.main?.querySelectorAll<HTMLElement>('section');
      secciones?.forEach((seccion) => {
        if (seccion.dataset['revealListo'] === 'si') return;
        seccion.dataset['revealListo'] = 'si';

        if (sinMovimiento) {
          seccion.classList.add('is-revealed');
          return;
        }
        seccion.classList.add('reveal-init');
        this.observer?.observe(seccion);
      });
    };

    this.zone.runOutsideAngular(() => {
      preparar();
      this.mutation = new MutationObserver(() => preparar());
      this.mutation.observe(this.main!, { childList: true, subtree: true });
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.mutation?.disconnect();
    window.removeEventListener('popstate', this.onPopState);
  }
}
