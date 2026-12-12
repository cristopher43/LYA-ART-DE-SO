import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-pie-pagina',
  imports: [RouterLink],
  templateUrl: './pie-pagina.html',
  styleUrl: './pie-pagina.css',
})
export class PiePagina {
  readonly tienda = inject(TiendaAli);
}
