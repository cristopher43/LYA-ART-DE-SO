import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CategoriaCatalogo } from '../modelos';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-catalogo',
  imports: [RouterLink],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.css',
})
export class Catalogo {
  readonly tienda = inject(TiendaAli);
  readonly categoriaSeleccionada = signal<'todas' | CategoriaCatalogo>('todas');

  /** Carpetas visibles: solo categorías con al menos un servicio activo. */
  readonly categoriasConServicios = computed(() => {
    const activos = this.tienda.serviciosActivos();
    return this.tienda
      .categoriasCatalogo()
      .map((cat) => ({
        ...cat,
        total: activos.filter((s) => s.categoria === cat.id).length,
      }))
      .filter((cat) => cat.total > 0);
  });

  readonly gruposVisibles = computed(() => {
    const filtro = this.categoriaSeleccionada();
    const activos = this.tienda.serviciosActivos();
    return this.categoriasConServicios()
      .filter((cat) => filtro === 'todas' || cat.id === filtro)
      .map((cat) => ({
        ...cat,
        servicios: activos.filter((s) => s.categoria === cat.id),
      }))
      .filter((grupo) => grupo.servicios.length > 0);
  });

  iconoCategoria(categoria: string): string {
    const mapa: Record<string, string> = {
      faciales: 'face_retouching_natural',
      unas: 'back_hand',
      masajes: 'spa',
      pestanas: 'visibility',
      maquillaje: 'brush',
    };
    return mapa[categoria] ?? 'auto_awesome';
  }
}
