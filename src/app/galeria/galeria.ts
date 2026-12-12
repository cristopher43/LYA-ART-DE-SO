import { Component, computed, inject, signal } from '@angular/core';
import { CategoriaCatalogo, ImagenGaleria } from '../modelos';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-galeria',
  imports: [],
  templateUrl: './galeria.html',
  styleUrl: './galeria.css',
})
export class Galeria {
  readonly tienda = inject(TiendaAli);
  readonly categoriaSeleccionada = signal<'todas' | CategoriaCatalogo>('todas');
  readonly imagenAmpliada = signal<ImagenGaleria | null>(null);

  readonly categorias: { id: CategoriaCatalogo; etiqueta: string }[] = [
    { id: 'unas', etiqueta: 'Uñas' },
    { id: 'faciales', etiqueta: 'Tratamientos faciales' },
    { id: 'masajes', etiqueta: 'Masajes' },
    { id: 'maquillaje', etiqueta: 'Maquillaje' },
    { id: 'pestanas', etiqueta: 'Pestañas' },
  ];

  readonly galeriaFiltrada = computed(() => {
    const cat = this.categoriaSeleccionada();
    const lista = this.tienda.galeriaAutorizada();
    return cat === 'todas' ? lista : lista.filter((i) => i.categoria === cat);
  });

  readonly claseChipActivo =
    'rounded-full bg-primary px-4 py-2 text-xs font-semibold text-on-primary sm:text-sm';
  readonly claseChipInactivo =
    'rounded-full bg-surface-container-low px-4 py-2 text-xs font-medium text-on-surface-variant hover:bg-surface-container sm:text-sm';
}
