import { Component, inject, signal } from '@angular/core';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-preguntas-frecuentes',
  imports: [],
  templateUrl: './preguntas-frecuentes.html',
  styleUrl: './preguntas-frecuentes.css',
})
export class PreguntasFrecuentes {
  readonly tienda = inject(TiendaAli);
  readonly idAbierta = signal<string | null>(this.tienda.preguntas()[0]?.id ?? null);

  alternar(id: string): void {
    this.idAbierta.set(this.idAbierta() === id ? null : id);
  }
}
