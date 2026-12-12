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

  readonly categorias: { id: CategoriaCatalogo; etiqueta: string }[] = [
    { id: 'unas', etiqueta: 'Uñas' },
    { id: 'faciales', etiqueta: 'Tratamientos faciales' },
    { id: 'masajes', etiqueta: 'Masajes' },
    { id: 'maquillaje', etiqueta: 'Maquillaje' },
    { id: 'pestanas', etiqueta: 'Pestañas' },
  ];

  readonly serviciosFiltrados = computed(() => {
    const cat = this.categoriaSeleccionada();
    const lista = this.tienda.serviciosActivos();
    return cat === 'todas' ? lista : lista.filter((s) => s.categoria === cat);
  });

  readonly claseChipActivo =
    'rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition sm:text-sm';
  readonly claseChipInactivo =
    'rounded-full bg-surface-container-low px-4 py-2 text-xs font-medium text-on-surface-variant transition hover:bg-surface-container sm:text-sm';
}
