import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import * as QRCode from 'qrcode';
import { EstadoTarjeta, IdEspecialidad, TarjetaFidelizacion } from '../modelos';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-fidelizacion',
  imports: [FormsModule, RouterLink],
  templateUrl: './fidelizacion.html',
  styleUrl: './fidelizacion.css',
})
export class Fidelizacion {
  readonly tienda = inject(TiendaAli);

  readonly modoAcceso = signal<'ingresar' | 'registrar'>('ingresar');
  identificador = '';
  nombreNuevo = '';
  telefonoNuevo = '';
  correoNuevo = '';
  readonly mensajeError = signal('');
  readonly imagenQr = signal<string>('');
  readonly filtroEspecialidad = signal<'todas' | IdEspecialidad>('todas');

  readonly tarjetasActivasPorPrograma = computed(() => {
    const clienta = this.tienda.clientaActiva();
    if (!clienta) return [];
    return this.tienda.programas().map((programa) => ({
      programa,
      tarjeta: this.tienda.obtenerTarjetaActivaEspecialidad(clienta.id, programa.idEspecialidad)!,
    }));
  });

  readonly historialFiltrado = computed(() => {
    const clienta = this.tienda.clientaActiva();
    if (!clienta) return [];
    const filtro = this.filtroEspecialidad();
    return this.tienda
      .obtenerTarjetasClienta(clienta.id)
      .filter((t) => filtro === 'todas' || t.idEspecialidad === filtro)
      .sort((a, b) => b.numeroCiclo - a.numeroCiclo);
  });

  constructor() {
    effect(() => {
      const clienta = this.tienda.clientaActiva();
      if (!clienta) {
        this.imagenQr.set('');
        return;
      }
      void QRCode.toDataURL(clienta.tokenQr, {
        width: 240,
        margin: 1,
        color: { dark: '#4a1f2f', light: '#ffffff' },
      }).then((url: string) => this.imagenQr.set(url));
    });
  }

  ingresar(): void {
    const res = this.tienda.iniciarSesionClienta(this.identificador);
    this.mensajeError.set(res.exito ? '' : res.mensaje);
    if (res.exito) this.identificador = '';
  }

  registrarme(): void {
    const res = this.tienda.autoRegistrarClienta({
      nombreCompleto: this.nombreNuevo,
      telefono: this.telefonoNuevo,
      correo: this.correoNuevo,
    });
    this.mensajeError.set(res.exito ? '' : res.mensaje);
    if (res.exito) {
      this.nombreNuevo = '';
      this.telefonoNuevo = '';
      this.correoNuevo = '';
    }
  }

  casillasSello(cantidad: number): number[] {
    return Array.from({ length: cantidad }, (_, i) => i);
  }

  visitasFaltantes(tarjeta: TarjetaFidelizacion): number {
    return Math.max(0, tarjeta.visitasRequeridas - tarjeta.sellos.length);
  }

  porcentajeProgreso(tarjeta: TarjetaFidelizacion): number {
    if (tarjeta.visitasRequeridas <= 0) return 0;
    return Math.min(100, Math.round((tarjeta.sellos.length / tarjeta.visitasRequeridas) * 100));
  }

  etiquetaEstado(estado: EstadoTarjeta): string {
    const mapa: Record<EstadoTarjeta, string> = {
      active: 'En progreso',
      reward_pending: 'Recompensa lista',
      closed: 'Cerrada',
    };
    return mapa[estado];
  }

  claseEstado(estado: EstadoTarjeta): string {
    const base = 'rounded-full px-3 py-1 text-xs font-semibold ';
    if (estado === 'reward_pending') return base + 'bg-secondary-container text-on-secondary-container';
    if (estado === 'closed') return base + 'bg-surface-container-highest text-on-surface-variant';
    return base + 'bg-primary-fixed text-on-primary-fixed';
  }
}
