import { Component, inject } from '@angular/core';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-boton-whatsapp',
  imports: [],
  templateUrl: './boton-whatsapp.html',
  styleUrl: './boton-whatsapp.css',
})
export class BotonWhatsapp {
  readonly tienda = inject(TiendaAli);
}
