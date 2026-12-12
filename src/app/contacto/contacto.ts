import { Component, inject } from '@angular/core';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-contacto',
  imports: [],
  templateUrl: './contacto.html',
  styleUrl: './contacto.css',
})
export class Contacto {
  readonly tienda = inject(TiendaAli);
}
