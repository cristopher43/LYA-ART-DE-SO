import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-ingreso',
  imports: [FormsModule, RouterLink],
  templateUrl: './ingreso.html',
  styleUrl: './ingreso.css',
})
export class Ingreso {
  readonly tienda = inject(TiendaAli);
  private readonly router = inject(Router);

  readonly modo = signal<'ingresar' | 'registrar'>('ingresar');
  identificador = '';
  nombreNuevo = '';
  telefonoNuevo = '';
  correoNuevo = '';
  readonly mensajeError = signal('');

  ingresar(): void {
    const res = this.tienda.iniciarSesionClienta(this.identificador);
    if (!res.exito) {
      this.mensajeError.set(res.mensaje);
      return;
    }
    this.mensajeError.set('');
    this.identificador = '';
    void this.router.navigateByUrl('/mi-cuenta');
  }

  registrarme(): void {
    const res = this.tienda.autoRegistrarClienta({
      nombreCompleto: this.nombreNuevo,
      telefono: this.telefonoNuevo,
      correo: this.correoNuevo,
    });
    if (!res.exito) {
      this.mensajeError.set(res.mensaje);
      return;
    }
    this.mensajeError.set('');
    this.nombreNuevo = '';
    this.telefonoNuevo = '';
    this.correoNuevo = '';
    void this.router.navigateByUrl('/mi-cuenta');
  }
}
