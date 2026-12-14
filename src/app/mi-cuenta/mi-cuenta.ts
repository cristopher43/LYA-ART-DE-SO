import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import * as QRCode from 'qrcode';
import {
  EstadoTarjeta,
  FinalidadConsentimiento,
  MetodoPago,
  ProgramaFidelizacion,
  Reserva,
  TarjetaFidelizacion,
} from '../modelos';
import { TiendaAli } from '../tienda';
import {
  clasePago,
  claseRegalo,
  claseReserva,
  etiquetaMetodo,
  etiquetaPago,
  etiquetaRegalo,
  etiquetaReserva,
} from '../core/estados';
import {
  formatearClp,
  formatearFecha,
  formatearFechaHora,
} from '../core/formato';

type PestanaCuenta = 'reservas' | 'pagos' | 'recompensas';

interface ResumenTarjeta {
  programa: ProgramaFidelizacion;
  tarjeta: TarjetaFidelizacion;
}

@Component({
  selector: 'app-mi-cuenta',
  imports: [FormsModule, RouterLink],
  templateUrl: './mi-cuenta.html',
  styleUrl: './mi-cuenta.css',
})
export class MiCuenta {
  readonly tienda = inject(TiendaAli);

  readonly formatearClp = formatearClp;
  readonly formatearFecha = formatearFecha;
  readonly formatearFechaHora = formatearFechaHora;
  readonly etiquetaReserva = etiquetaReserva;
  readonly claseReserva = claseReserva;
  readonly etiquetaPago = etiquetaPago;
  readonly clasePago = clasePago;
  readonly etiquetaRegalo = etiquetaRegalo;
  readonly claseRegalo = claseRegalo;
  readonly etiquetaMetodo = etiquetaMetodo;

  readonly pestanaActiva = signal<PestanaCuenta>('reservas');
  readonly mensajeEstado = signal('');
  readonly estadoExito = signal(true);
  readonly imagenQr = signal('');
  readonly mostrarFormPago = signal(false);
  readonly mostrarHistorialReservas = signal(false);

  readonly cliente = computed(() => this.tienda.clientaActiva());

  readonly reservasClienta = computed(() => {
    const cli = this.cliente();
    return cli ? this.tienda.reservasDeClienta(cli.id) : [];
  });

  readonly reservasActivas = computed(() =>
    this.reservasClienta().filter((r) =>
      ['requested', 'awaiting_deposit', 'confirmed'].includes(r.estado)
    )
  );

  readonly reservasHistorial = computed(() =>
    this.reservasClienta().filter(
      (r) => !['requested', 'awaiting_deposit', 'confirmed'].includes(r.estado)
    )
  );

  readonly pagosClienta = computed(() => {
    const cli = this.cliente();
    return cli ? this.tienda.pagosDeClienta(cli.id) : [];
  });

  readonly regalosClienta = computed(() => {
    const cli = this.cliente();
    return cli ? this.tienda.regalosDeClienta(cli.id) : [];
  });

  readonly tarjetasResumen = computed<ResumenTarjeta[]>(() => {
    const cli = this.cliente();
    if (!cli) return [];
    return this.tienda
      .programas()
      .map((programa) => ({
        programa,
        tarjeta: this.tienda.obtenerTarjetaActivaEspecialidad(cli.id, programa.idEspecialidad),
      }))
      .filter((item): item is ResumenTarjeta => Boolean(item.tarjeta));
  });

  readonly tarjetasPremio = computed(() =>
    this.tarjetasResumen()
      .map((item) => item.tarjeta)
      .filter((t) => t.estado === 'reward_pending')
  );

  readonly metodos: MetodoPago[] = ['transferencia', 'efectivo', 'debito', 'credito', 'otro'];

  readonly finalidades: {
    id: FinalidadConsentimiento;
    titulo: string;
    detalle: string;
  }[] = [
    {
      id: 'tratamiento_datos',
      titulo: 'Tratamiento de mis datos personales',
      detalle: 'Necesario para mantener tu ficha, tus reservas y tu historial de atenciones.',
    },
    {
      id: 'testimonio',
      titulo: 'Publicar mi opinión como testimonio',
      detalle: 'Permite mostrar tu comentario en el sitio con tu nombre o iniciales.',
    },
    {
      id: 'galeria',
      titulo: 'Usar fotos de mi atención en la galería',
      detalle: 'Solo imágenes autorizadas; puedes retirar este permiso cuando quieras.',
    },
    {
      id: 'comunicaciones',
      titulo: 'Recibir novedades y recordatorios',
      detalle: 'Mensajes ocasionales sobre horarios, promociones y beneficios.',
    },
  ];

  // Registro de pagos
  pagoMonto: number | null = null;
  pagoMetodo: MetodoPago = 'transferencia';
  pagoReferencia = '';
  pagoReservaId = '';

  // Regalos
  readonly regalando = signal<string | null>(null);
  destinatariaRegalo = '';
  notaRegalo = '';

  constructor() {
    effect(() => {
      const cli = this.cliente();
      if (!cli) {
        this.imagenQr.set('');
        return;
      }
      void QRCode.toDataURL(cli.tokenQr, {
        width: 360,
        margin: 1,
        color: { dark: '#4a1f2f', light: '#ffffff' },
      }).then((url: string) => this.imagenQr.set(url));
    });
  }

  cambiarPestana(pestana: PestanaCuenta): void {
    this.pestanaActiva.set(pestana);
    this.mensajeEstado.set('');
  }

  nombreServicio(idServicio: string): string {
    return this.tienda.obtenerServicio(idServicio)?.nombre ?? 'Servicio';
  }

  reservaFecha(idReserva: string): string {
    return this.tienda.reservas().find((r) => r.id === idReserva)?.comienzaEn ?? '';
  }

  visitasFaltantes(tarjeta: TarjetaFidelizacion): number {
    return Math.max(0, tarjeta.visitasRequeridas - tarjeta.sellos.length);
  }

  casillasSello(cantidad: number): number[] {
    return Array.from({ length: cantidad }, (_, i) => i);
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
    const base = 'rounded-full px-3 py-1 text-[11px] font-semibold ';
    if (estado === 'reward_pending') return base + 'bg-secondary-container text-on-secondary-container';
    if (estado === 'closed') return base + 'bg-surface-container-highest text-on-surface-variant';
    return base + 'bg-primary-fixed text-on-primary-fixed';
  }

  abrirFormPago(): void {
    this.pestanaActiva.set('pagos');
    this.mostrarFormPago.set(true);
    this.mensajeEstado.set('');
  }

  registrarPago(): void {
    const cli = this.cliente();
    if (!cli) return;
    if (this.pagoMonto === null || this.pagoMonto <= 0) {
      this.mostrarAviso(false, 'Ingresa el monto que transferiste o pagaste.');
      return;
    }

    const res = this.tienda.registrarPago({
      idClienta: cli.id,
      montoClp: Number(this.pagoMonto),
      metodo: this.pagoMetodo,
      idReserva: this.pagoReservaId || undefined,
      referenciaTransferencia: this.pagoReferencia,
    });
    this.mostrarAviso(res.exito, res.mensaje);

    if (res.exito) {
      this.pagoMonto = null;
      this.pagoReferencia = '';
      this.pagoReservaId = '';
      this.pagoMetodo = 'transferencia';
      this.mostrarFormPago.set(false);
    }
  }

  prepararAbono(reserva: Reserva): void {
    this.pestanaActiva.set('pagos');
    this.mostrarFormPago.set(true);
    this.pagoReservaId = reserva.id;
    this.pagoMonto = reserva.abonoRequeridoClp;
    this.pagoReferencia = '';
    this.mensajeEstado.set('');
  }

  async cancelarReserva(reserva: Reserva): Promise<void> {
    const res = await this.tienda.cancelarReserva(
      reserva.id,
      'Cancelada por la clienta desde su cuenta.'
    );
    this.mostrarAviso(res.exito, res.mensaje);
  }

  whatsappComprobante(): string {
    return this.tienda.generarEnlaceWhatsapp(
      'Hola, acabo de registrar un pago en mi cuenta. Te envío el comprobante para que lo valides.'
    );
  }

  abrirRegalo(idTarjeta: string): void {
    this.regalando.set(idTarjeta);
    this.destinatariaRegalo = '';
    this.notaRegalo = '';
  }

  confirmarRegalo(): void {
    const idTarjeta = this.regalando();
    if (!idTarjeta) return;
    if (!this.destinatariaRegalo.trim()) {
      this.mostrarAviso(false, 'Indica a quién le regalarás la recompensa.');
      return;
    }
    const res = this.tienda.crearRegalo(
      idTarjeta,
      this.destinatariaRegalo,
      this.notaRegalo
    );
    this.mostrarAviso(res.exito, res.mensaje);
    if (res.exito) {
      this.regalando.set(null);
      this.destinatariaRegalo = '';
      this.notaRegalo = '';
    }
  }

  consentimientoVigente(finalidad: FinalidadConsentimiento): boolean | null {
    const cli = this.cliente();
    return cli ? this.tienda.consentimientoVigente(cli.id, finalidad) : null;
  }

  cambiarConsentimiento(finalidad: FinalidadConsentimiento, evento: Event): void {
    const cli = this.cliente();
    if (!cli) return;
    const otorgado = (evento.target as HTMLInputElement).checked;
    const res = this.tienda.registrarConsentimiento({
      idClienta: cli.id,
      finalidad,
      otorgado,
      origen: 'mi_cuenta',
    });
    this.mostrarAviso(res.exito, res.mensaje);
  }

  cerrarSesion(): void {
    this.tienda.cerrarSesionClienta();
    this.mensajeEstado.set('');
  }

  private mostrarAviso(exito: boolean, mensaje: string): void {
    this.estadoExito.set(exito);
    this.mensajeEstado.set(mensaje);
  }
}
