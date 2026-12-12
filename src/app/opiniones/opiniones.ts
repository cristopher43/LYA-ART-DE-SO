import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-opiniones',
  imports: [FormsModule],
  templateUrl: './opiniones.html',
  styleUrl: './opiniones.css',
})
export class Opiniones {
  readonly tienda = inject(TiendaAli);

  nombreClienta = this.tienda.clientaActiva()?.nombreCompleto ?? '';
  servicioTexto = '';
  calificacion = 5;
  comentario = '';
  mensajeEstado = signal('');
  estadoExito = signal(false);

  enviarOpinion(): void {
    const res = this.tienda.agregarTestimonio({
      nombreClienta: this.nombreClienta,
      servicioTexto: this.servicioTexto,
      calificacion: this.calificacion,
      comentario: this.comentario,
    });

    this.estadoExito.set(res.exito);
    this.mensajeEstado.set(res.mensaje);

    if (res.exito) {
      this.servicioTexto = '';
      this.calificacion = 5;
      this.comentario = '';
    }
  }
}
