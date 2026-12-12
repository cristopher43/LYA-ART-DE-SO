import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Reserva } from '../modelos';
import { TiendaAli } from '../tienda';
import {
  DIAS_SEMANA,
  combinarFechaHora,
  fechaLocalIso,
  formatearClp,
  formatearFechaHora,
  sumarDias,
  sumarMinutos,
} from '../core/formato';

@Component({
  selector: 'app-reservar',
  imports: [FormsModule, RouterLink],
  templateUrl: './reservar.html',
  styleUrl: './reservar.css',
})
export class Reservar {
  readonly tienda = inject(TiendaAli);
  private readonly ruta = inject(ActivatedRoute);
  readonly formatearClp = formatearClp;
  readonly formatearFechaHora = formatearFechaHora;
  readonly diasSemana = DIAS_SEMANA;

  readonly fechaMinima = fechaLocalIso();
  readonly fechaSugerida = fechaLocalIso(sumarDias(new Date(), 1));

  identificador = '';
  nombreRapido = '';
  telefonoRapido = '';
  correoRapido = '';
  readonly mensajeAcceso = signal('');

  idServicio = this.tienda.serviciosActivos()[0]?.id ?? '';
  fecha = this.fechaSugerida;
  hora = '10:00';
  notas = '';

  readonly reservaCreada = signal<Reserva | null>(null);
  readonly mensajeReserva = signal('');
  readonly datosCopiados = signal(false);

  readonly servicioSeleccionado = computed(
    () => this.tienda.serviciosActivos().find((s) => s.id === this.idServicio) ?? null
  );

  readonly diasAbiertos = computed(() => this.tienda.horarios().filter((h) => h.estaAbierto));

  estaHoraDisponible(horaStr: string): boolean {
    if (!this.fecha || !this.idServicio) return false;
    const servicio = this.tienda.servicios().find((s) => s.id === this.idServicio);
    if (!servicio) return false;
    const comienzaEn = combinarFechaHora(this.fecha, horaStr);
    const fechaInicio = new Date(comienzaEn);
    if (Number.isNaN(fechaInicio.getTime()) || fechaInicio.getTime() < Date.now()) {
      return false;
    }
    const terminaEn = sumarMinutos(comienzaEn, this.tienda.duracionServicio(servicio));
    return this.tienda.hayDisponibilidad(comienzaEn, terminaEn);
  }

  constructor() {
    const solicitado = this.ruta.snapshot.queryParamMap.get('servicio');
    if (solicitado && this.tienda.serviciosActivos().some((s) => s.id === solicitado)) {
      this.idServicio = solicitado;
    }
  }

  ingresar(): void {
    const res = this.tienda.iniciarSesionClienta(this.identificador);
    this.mensajeAcceso.set(res.exito ? '' : res.mensaje);
    if (res.exito) this.identificador = '';
  }

  solicitarReserva(): void {
    let clienta = this.tienda.clientaActiva();
    if (!clienta) {
      const existente =
        this.tienda.buscarClienta(this.telefonoRapido) ||
        (this.correoRapido.trim() ? this.tienda.buscarClienta(this.correoRapido) : null);

      if (existente) {
        clienta = existente;
      } else {
        const reg = this.tienda.registrarClienta({
          nombreCompleto: this.nombreRapido,
          telefono: this.telefonoRapido,
          correo: this.correoRapido.trim() || undefined,
        });
        if (!reg.exito || !reg.datos) {
          this.mensajeReserva.set(
            reg.mensaje || 'Ingresa tu nombre completo y un número de teléfono válido.'
          );
          return;
        }
        clienta = reg.datos;
      }
    }
    if (!this.idServicio || !this.fecha || !this.hora) {
      this.mensajeReserva.set('Selecciona el servicio, la fecha y la hora.');
      return;
    }

    const comienzaEn = combinarFechaHora(this.fecha, this.hora);
    const res = this.tienda.crearReserva({
      idClienta: clienta.id,
      idServicio: this.idServicio,
      comienzaEn,
      notasClienta: this.notas,
    });

    if (!res.exito || !res.datos) {
      this.mensajeReserva.set(res.mensaje);
      return;
    }

    this.mensajeReserva.set('');
    this.notas = '';
    this.reservaCreada.set(res.datos);
  }

  nuevaSolicitud(): void {
    this.reservaCreada.set(null);
    this.mensajeReserva.set('');
  }

  iconoServicio(categoria: string): string {
    const mapa: Record<string, string> = {
      faciales: 'face_retouching_natural',
      unas: 'back_hand',
      masajes: 'spa',
      pestanas: 'visibility',
      maquillaje: 'brush',
    };
    return mapa[categoria] ?? 'auto_awesome';
  }

  copiarDatosTransferencia(): void {
    const d = this.tienda.configuracionApp().datosTransferencia;
    const texto = `Banco: ${d.banco}\nCuenta: ${d.cuenta}\nTitular: ${d.titular}\nRUT: ${d.rut}`;
    void navigator.clipboard?.writeText(texto);
    this.datosCopiados.set(true);
    setTimeout(() => this.datosCopiados.set(false), 2500);
  }

  whatsappComprobante(reserva: Reserva): string {
    const nombreServicio =
      this.tienda.servicios().find((s) => s.id === reserva.idServicio)?.nombre ?? 'Atención en estudio';
    return this.tienda.generarEnlaceWhatsapp(
      `🌸 *Nueva Reserva — Art de Soi* 🌸\n\n¡Hola! Acabo de agendar una solicitud desde la web y quiero confirmar mi hora:\n\n✨ *Servicio:* ${nombreServicio}\n📅 *Fecha y hora:* ${this.formatearFechaHora(reserva.comienzaEn)}\n💳 *Abono:* ${this.formatearClp(reserva.abonoRequeridoClp)}\n\n📎 Adjunto mi comprobante de transferencia.\n¡Quedo atenta a su confirmación, muchas gracias! 💕`
    );
  }
}
