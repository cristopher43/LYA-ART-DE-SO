import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  readonly tienda = inject(TiendaAli);
}
