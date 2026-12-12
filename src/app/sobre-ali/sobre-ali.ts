import { Component, inject } from '@angular/core';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-sobre-ali',
  imports: [],
  templateUrl: './sobre-ali.html',
  styleUrl: './sobre-ali.css',
})
export class SobreAli {
  readonly tienda = inject(TiendaAli);
}
