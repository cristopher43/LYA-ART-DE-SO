import { Component, inject } from '@angular/core';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-promociones',
  imports: [],
  templateUrl: './promociones.html',
  styleUrl: './promociones.css',
})
export class Promociones {
  readonly tienda = inject(TiendaAli);
}
