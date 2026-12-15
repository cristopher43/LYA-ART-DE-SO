import { Component, computed, inject, signal, viewChild, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CategoriaCatalogo, EstadoReserva, Reserva, Servicio } from '../modelos';
import { TiendaAli } from '../tienda';
import { etiquetaReserva } from '../core/estados';

/** Guarda la última solicitud sin cuenta para poder consultar su estado al volver. */
const CLAVE_RESERVA_LOCAL = 'artdesoi.reservaPendiente';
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

  readonly etiquetaConfirmada = etiquetaReserva('confirmed');
  readonly reservaCreada = signal<Reserva | null>(null);
  readonly telefonoReserva = signal('');
  readonly estadoPublico = signal<string | null>(null);
  readonly mensajeEstado = signal('');
  readonly consultandoEstado = signal(false);
  readonly mensajeReserva = signal('');
  readonly datosCopiados = signal(false);
  readonly enviando = signal(false);
  readonly categoriaSeleccionada = signal<CategoriaCatalogo>(
    this.tienda.serviciosActivos()[0]?.categoria ?? 'faciales'
  );
  private readonly bloqueConfirmacion = viewChild<ElementRef<HTMLElement>>('confirmacion');

  readonly servicioSeleccionado = computed(
    () => this.tienda.serviciosActivos().find((s) => s.id === this.idServicio) ?? null
  );

  /** Carpetas visibles: solo categorías que tienen al menos un servicio activo. */
  readonly categoriasConServicios = computed(() => {
    const activos = this.tienda.serviciosActivos();
    return this.tienda
      .categoriasCatalogo()
      .map((cat) => ({
        ...cat,
        total: activos.filter((s) => s.categoria === cat.id).length,
      }))
      .filter((cat) => cat.total > 0);
  });

  readonly serviciosDeCategoria = computed(() =>
    this.tienda.serviciosActivos().filter((s) => s.categoria === this.categoriaSeleccionada())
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
    try {
      const guardado = localStorage.getItem(CLAVE_RESERVA_LOCAL);
      if (guardado) {
        const datos = JSON.parse(guardado) as { reserva: Reserva; telefono: string };
        this.reservaCreada.set(datos.reserva);
        this.telefonoReserva.set(datos.telefono);
      }
    } catch {
      localStorage.removeItem(CLAVE_RESERVA_LOCAL);
    }

    const solicitado = this.ruta.snapshot.queryParamMap.get('servicio');
    const activos = this.tienda.serviciosActivos();
    const inicial =
      (solicitado ? activos.find((s) => s.id === solicitado) : undefined) ?? activos[0];
    if (inicial) {
      this.idServicio = inicial.id;
      this.categoriaSeleccionada.set(inicial.categoria);
    }
  }

  seleccionarCategoria(categoria: CategoriaCatalogo): void {
    this.categoriaSeleccionada.set(categoria);
    const primero = this.serviciosDeCategoria()[0];
    this.idServicio = primero?.id ?? '';
  }

  seleccionarServicio(servicio: Servicio): void {
    this.idServicio = servicio.id;
    this.categoriaSeleccionada.set(servicio.categoria);
  }

  ingresar(): void {
    const res = this.tienda.iniciarSesionClienta(this.identificador);
    this.mensajeAcceso.set(res.exito ? '' : res.mensaje);
    if (res.exito) this.identificador = '';
  }

  async solicitarReserva(): Promise<void> {
    if (this.enviando()) return;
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
    this.enviando.set(true);
    this.mensajeReserva.set('');
    try {
      const res = await this.tienda.crearReserva({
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
      this.telefonoReserva.set(clienta.telefono);
      this.estadoPublico.set(null);
      this.mensajeEstado.set('');
      localStorage.setItem(
        CLAVE_RESERVA_LOCAL,
        JSON.stringify({ reserva: res.datos, telefono: clienta.telefono })
      );

      // La confirmación aparece arriba del formulario: llevamos la vista ahí
      // para que la clienta no tenga que subir manualmente.
      setTimeout(() => {
        const bloque = this.bloqueConfirmacion()?.nativeElement;
        if (!bloque) return;
        const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        bloque.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
        bloque.focus({ preventScroll: true });
      });
    } finally {
      this.enviando.set(false);
    }
  }

  /** Enlace para agregar la hora confirmada a Google Calendar. */
  enlaceCalendario(): string {
    const reserva = this.reservaCreada();
    if (!reserva) return '';
    const nombre = this.tienda.obtenerServicio(reserva.idServicio)?.nombre ?? 'Atención';
    return this.tienda.generarEnlaceGoogleCalendar(
      `Hora en Art de Soi · ${nombre}`,
      reserva.comienzaEn,
      reserva.terminaEn,
      `Duración: ${reserva.duracionMinutosCopia} minutos`
    );
  }

  /** Consulta en el servidor si la solicitud ya fue confirmada o cancelada. */
  async actualizarEstado(): Promise<void> {
    const reserva = this.reservaCreada();
    if (!reserva || this.consultandoEstado()) return;
    this.consultandoEstado.set(true);
    this.mensajeEstado.set('');
    try {
      const res = await this.tienda.consultarEstadoReservaPublica(reserva.id, this.telefonoReserva());
      if (res.exito && res.datos) {
        this.estadoPublico.set(etiquetaReserva(res.datos.estado as EstadoReserva));
      } else {
        this.mensajeEstado.set(res.mensaje);
      }
    } finally {
      this.consultandoEstado.set(false);
    }
  }

  nuevaSolicitud(): void {
    localStorage.removeItem(CLAVE_RESERVA_LOCAL);
    this.estadoPublico.set(null);
    this.mensajeEstado.set('');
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
