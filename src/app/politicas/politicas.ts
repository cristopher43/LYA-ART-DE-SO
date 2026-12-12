import { Component, inject } from '@angular/core';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-politicas',
  imports: [],
  templateUrl: './politicas.html',
  styleUrl: './politicas.css',
})
export class Politicas {
  readonly tienda = inject(TiendaAli);
}
