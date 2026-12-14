import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-restablecer-contrasena',
  imports: [FormsModule, RouterLink],
  templateUrl: './restablecer-contrasena.html',
})
export class RestablecerContrasena {
  private readonly tienda = inject(TiendaAli);

  readonly verificando = signal(true);
  readonly adminVerificado = signal(false);
  readonly guardando = signal(false);
  readonly completado = signal(false);
  readonly mensaje = signal('');
  claveNueva = '';
  confirmarClave = '';

  constructor() {
    void this.tienda
      .puedeCambiarContrasenaAdmin()
      .then((permitido) => this.adminVerificado.set(permitido))
      .finally(() => this.verificando.set(false));
  }

  async guardarContrasena(): Promise<void> {
    this.mensaje.set('');
    if (this.claveNueva.length < 8) {
      this.mensaje.set('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (this.claveNueva !== this.confirmarClave) {
      this.mensaje.set('Las contraseñas no coinciden.');
      return;
    }

    this.guardando.set(true);
    try {
      const resultado = await this.tienda.actualizarContrasenaAdmin(this.claveNueva);
      this.mensaje.set(resultado.mensaje);
      if (resultado.exito) {
        this.completado.set(true);
        this.claveNueva = '';
        this.confirmarClave = '';
      }
    } catch {
      this.mensaje.set('No se pudo actualizar la contraseña. Solicita un enlace nuevo e inténtalo otra vez.');
    } finally {
      this.guardando.set(false);
    }
  }
}
