import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CategoriaCatalogo,
  Clienta,
  EstadoPago,
  FinalidadConsentimiento,
  IdEspecialidad,
  ImagenGaleria,
  PreguntaFrecuente,
  Promocion,
  Servicio,
  Testimonio,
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
  DIAS_SEMANA,
  fechaLocalIso,
  formatearClp,
  formatearFechaHora,
  nombreDia,
} from '../core/formato';

type PestanaAdmin =
  | 'resumen'
  | 'reservas'
  | 'pagos'
  | 'atenciones'
  | 'clientas'
  | 'agenda'
  | 'tarjetas'
  | 'regalos'
  | 'contenidos'
  | 'configuracion'
  | 'auditoria';

@Component({
  selector: 'app-panel-admin',
  imports: [FormsModule],
  templateUrl: './panel-admin.html',
  styleUrl: './panel-admin.css',
})
export class PanelAdmin {
  readonly tienda = inject(TiendaAli);

  readonly formatearClp = formatearClp;
  readonly formatearFechaHora = formatearFechaHora;
  readonly nombreDia = nombreDia;
  readonly etiquetaReserva = etiquetaReserva;
  readonly claseReserva = claseReserva;
  readonly etiquetaPago = etiquetaPago;
  readonly clasePago = clasePago;
  readonly etiquetaRegalo = etiquetaRegalo;
  readonly claseRegalo = claseRegalo;
  readonly etiquetaMetodo = etiquetaMetodo;
  readonly diasSemana = DIAS_SEMANA;
  readonly finalidadesAdmin: { id: FinalidadConsentimiento; titulo: string }[] = [
    { id: 'tratamiento_datos', titulo: 'Datos personales' },
    { id: 'testimonio', titulo: 'Testimonio' },
    { id: 'galeria', titulo: 'Galería' },
    { id: 'comunicaciones', titulo: 'Comunicaciones' },
  ];

  correoAdmin = '';
  claveAdmin = '';
  readonly enviandoAccesoAdmin = signal(false);
  readonly enviandoRecuperacionAdmin = signal(false);
  readonly errorIngreso = signal('');
  readonly pestanaActiva = signal<PestanaAdmin>('resumen');
  readonly mensajeEstado = signal('');
  readonly estadoExito = signal(true);

  busquedaClienta = '';
  readonly idClientaSeleccionada = signal<string | null>(this.tienda.clientas()[0]?.id ?? null);
  idServicioAtencion = this.tienda.servicios()[0]?.id ?? '';
  idPagoAtencion = this.idClientaSeleccionada()
    ? this.tienda.pagosValidadosDeClienta(this.idClientaSeleccionada()!)[0]?.id ?? ''
    : '';
  fechaAtencion = fechaLocalIso();
  notasAtencion = '';

  readonly idTarjetaCorrigiendo = signal<string | null>(null);
  motivoCorreccion = '';

  nombreNuevaClienta = '';
  telefonoNuevaClienta = '';
  correoNuevaClienta = '';

  readonly servicioEditando = signal<Servicio | null>(null);
  readonly subiendoFotoServicio = signal(false);
  fotoServicioSeleccionada: File | null = null;
  fotoServicioPreview = '';
  readonly testimonioEditando = signal<Testimonio | null>(null);
  readonly preguntaEditando = signal<PreguntaFrecuente | null>(null);
  readonly imagenGaleriaEditando = signal<ImagenGaleria | null>(null);
  readonly subiendoFotoGaleria = signal(false);
  fotoGaleriaSeleccionada: File | null = null;
  fotoGaleriaPreview = '';
  categoriaNuevaTexto = '';
  precioInput = '';
  precioAproximado = false;
  duracionMinutosInput: number | null = 60;
  beneficiosTexto = '';
  formDireccion = this.tienda.configuracion().direccion;

  // Reservas
  motivoCancelacion = '';
  // Pagos
  readonly filtroPago = signal<'pending_review' | 'all'>('pending_review');
  notaRevision = '';
  // Agenda
  motivoBloqueo = '';
  bloqueoDesde = '';
  bloqueoHasta = '';
  // Regalos
  readonly tarjetaRegalando = signal<string | null>(null);
  destinatariaRegalo = '';
  notaRegalo = '';
  codigoCanje = '';
  nombrePersonaCanje = '';
  // Configuración
  formConfig = {
    nombreNegocio: this.tienda.configuracionApp().nombreNegocio,
    telefonoWhatsapp: this.tienda.configuracionApp().telefonoWhatsapp,
    correoContacto: this.tienda.configuracionApp().correoContacto,
    abonoRequeridoClp: this.tienda.configuracionApp().abonoRequeridoClp,
    diasVigenciaRecompensa: this.tienda.configuracionApp().diasVigenciaRecompensa,
    horasMinimasCancelacion: this.tienda.configuracionApp().horasMinimasCancelacion,
  };

  readonly mostrarMasPestanas = signal(false);
  readonly escanerQrAbierto = signal(false);
  readonly errorEscanerQr = signal('');
  readonly iniciandoCamara = signal(false);
  private streamQr: MediaStream | null = null;
  private intervaloQr: ReturnType<typeof setInterval> | null = null;
  private procesandoQr = false;
  private ultimoCodigoRechazado = '';

  readonly pestanasPrincipales: { id: PestanaAdmin; etiqueta: string; icono: string }[] = [
    { id: 'resumen', etiqueta: 'Resumen', icono: 'dashboard' },
    { id: 'reservas', etiqueta: 'Reservas', icono: 'event' },
    { id: 'atenciones', etiqueta: 'Atenciones y sellos', icono: 'fact_check' },
    { id: 'clientas', etiqueta: 'Clientas', icono: 'group' },
    { id: 'contenidos', etiqueta: 'Servicios', icono: 'edit_note' },
  ];

  readonly pestanasSecundarias: { id: PestanaAdmin; etiqueta: string; icono: string }[] = [
    { id: 'pagos', etiqueta: 'Pagos', icono: 'payments' },
    { id: 'agenda', etiqueta: 'Agenda', icono: 'calendar_month' },
    { id: 'tarjetas', etiqueta: 'Tarjetas', icono: 'loyalty' },
    { id: 'regalos', etiqueta: 'Regalos', icono: 'redeem' },
    { id: 'configuracion', etiqueta: 'Configuración', icono: 'settings' },
    { id: 'auditoria', etiqueta: 'Historial', icono: 'history' },
  ];

  seleccionarPestana(id: PestanaAdmin): void {
    this.pestanaActiva.set(id);
    this.mostrarMasPestanas.set(false);
  }

  readonly tarjetasPendientesPremio = computed(() =>
    this.tienda.tarjetas().filter((t) => t.estado === 'reward_pending')
  );

  readonly clientasFiltradas = computed(() => {
    const q = this.busquedaClienta.trim().toLowerCase();
    const lista = this.tienda.clientas();
    if (!q) return lista;
    return lista.filter(
      (c) =>
        c.nombreCompleto.toLowerCase().includes(q) ||
        c.codigo.toLowerCase().includes(q) ||
        c.telefono.toLowerCase().includes(q) ||
        c.tokenQr.toLowerCase().includes(q)
    );
  });

  readonly clientaSeleccionada = computed(() => {
    const id = this.idClientaSeleccionada();
    return this.tienda.clientas().find((c) => c.id === id) ?? null;
  });

  readonly tarjetasActivasClientaSeleccionada = computed(() => {
    const cli = this.clientaSeleccionada();
    if (!cli) return [];
    return this.tienda
      .programas()
      .map((p) => this.tienda.obtenerTarjetaActivaEspecialidad(cli.id, p.idEspecialidad)!)
      .filter(Boolean);
  });

  readonly pagosDisponiblesClienta = computed(() => {
    const cli = this.clientaSeleccionada();
    if (!cli) return [];
    return this.tienda.pagosValidadosDeClienta(cli.id);
  });

  readonly reservasOrdenadas = computed(() =>
    [...this.tienda.reservas()].sort((a, b) => b.comienzaEn.localeCompare(a.comienzaEn))
  );

  readonly pagosFiltrados = computed(() => {
    const filtro = this.filtroPago();
    const lista = [...this.tienda.pagos()].sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
    return filtro === 'all' ? lista : lista.filter((p) => p.estado === filtro);
  });

  readonly regalosOrdenados = computed(() =>
    [...this.tienda.regalos()].sort((a, b) => b.creadoEn.localeCompare(a.creadoEn))
  );

  readonly consentimientosClienta = computed(() => {
    const cli = this.clientaSeleccionada();
    return cli ? this.tienda.consentimientosDeClienta(cli.id) : [];
  });

  async ingresarAdmin(): Promise<void> {
    this.enviandoAccesoAdmin.set(true);
    try {
      const resultado = await this.tienda.iniciarSesionAdmin(this.correoAdmin, this.claveAdmin);
      this.errorIngreso.set(resultado.mensaje);
      this.estadoExito.set(resultado.exito);
      if (resultado.exito) this.claveAdmin = '';
    } catch {
      this.errorIngreso.set('No se pudo iniciar sesión. Inténtalo nuevamente.');
      this.estadoExito.set(false);
    } finally {
      this.enviandoAccesoAdmin.set(false);
    }
  }

  async enviarRecuperacionAdmin(): Promise<void> {
    this.enviandoRecuperacionAdmin.set(true);
    try {
      const resultado = await this.tienda.solicitarRecuperacionAdmin(this.correoAdmin);
      this.errorIngreso.set(resultado.mensaje);
      this.estadoExito.set(resultado.exito);
    } catch {
      this.errorIngreso.set('No se pudo enviar el correo de recuperación. Inténtalo más tarde.');
      this.estadoExito.set(false);
    } finally {
      this.enviandoRecuperacionAdmin.set(false);
    }
  }

  seleccionarClienta(cli: Clienta): void {
    this.idClientaSeleccionada.set(cli.id);
    this.idTarjetaCorrigiendo.set(null);
    this.idPagoAtencion = this.tienda.pagosValidadosDeClienta(cli.id)[0]?.id ?? '';
  }

  async abrirEscanerQr(): Promise<void> {
    this.errorEscanerQr.set('');
    this.ultimoCodigoRechazado = '';
    this.escanerQrAbierto.set(true);
    this.iniciandoCamara.set(true);

    if (!navigator.mediaDevices?.getUserMedia) {
      this.iniciandoCamara.set(false);
      this.errorEscanerQr.set(
        'Tu navegador no permite abrir la cámara. Puedes buscar a la clienta por nombre, teléfono o código.'
      );
      return;
    }

    let solicitudCamara: Promise<MediaStream> | null = null;
    try {
      solicitudCamara = navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      const limiteEspera = new Promise<never>((_, rechazar) => {
        setTimeout(() => rechazar(new Error('tiempo de espera')), 20000);
      });

      this.streamQr = await Promise.race([solicitudCamara, limiteEspera]);
      this.iniciandoCamara.set(false);
      // Espera a que el modal pinte el <video> antes de conectar la cámara.
      setTimeout(() => void this.iniciarLecturaQr(), 150);
    } catch {
      this.iniciandoCamara.set(false);
      this.errorEscanerQr.set(
        'No pudimos abrir la cámara. Acepta el permiso del navegador o búscala por nombre o código.'
      );
      // Si el permiso se concede después del aviso, liberamos la cámara.
      void solicitudCamara
        ?.then((stream) => stream.getTracks().forEach((t) => t.stop()))
        .catch(() => undefined);
    }
  }

  private async iniciarLecturaQr(): Promise<void> {
    const video = document.getElementById('video-escaner-qr') as HTMLVideoElement | null;
    if (!video || !this.streamQr) return;

    video.srcObject = this.streamQr;
    try {
      await video.play();
    } catch {
      // Algunos navegadores requieren un gesto; el botón de abrir ya lo fue.
    }

    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
        };
      }
    ).BarcodeDetector;

    const detectorNativo = BarcodeDetectorCtor
      ? new BarcodeDetectorCtor({ formats: ['qr_code'] })
      : null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    // Respaldo para iPhone/Safari y navegadores sin BarcodeDetector.
    let leerConJsQr: ((datos: Uint8ClampedArray, ancho: number, alto: number) => string | null) | null =
      null;
    if (!detectorNativo) {
      try {
        const modulo = await import('jsqr');
        const decodificar = modulo.default;
        leerConJsQr = (datos, ancho, alto) => {
          const resultado = decodificar(datos, ancho, alto, {
            inversionAttempts: 'dontInvert',
          });
          return resultado?.data ?? null;
        };
      } catch {
        this.errorEscanerQr.set(
          'No se pudo cargar el lector de QR. Busca a la clienta por nombre, teléfono o código.'
        );
        return;
      }
    }

    const leerCuadro = async (): Promise<string | null> => {
      if (detectorNativo) {
        const codigos = await detectorNativo.detect(video);
        return codigos[0]?.rawValue?.trim() ?? null;
      }
      if (!leerConJsQr || !ctx) return null;
      const ancho = video.videoWidth;
      const alto = video.videoHeight;
      if (!ancho || !alto) return null;
      canvas.width = ancho;
      canvas.height = alto;
      ctx.drawImage(video, 0, 0, ancho, alto);
      const imagen = ctx.getImageData(0, 0, ancho, alto);
      return leerConJsQr(imagen.data, ancho, alto);
    };

    this.intervaloQr = setInterval(() => {
      if (!this.escanerQrAbierto() || this.procesandoQr || video.readyState < 2) return;
      this.procesandoQr = true;
      void leerCuadro()
        .then((valor) => {
          if (valor) this.procesarCodigoQr(valor);
        })
        .catch(() => {
          // Ignorar errores puntuales de lectura de cuadro.
        })
        .finally(() => {
          this.procesandoQr = false;
        });
    }, 350);
  }

  private procesarCodigoQr(valorLeido: string): void {
    const valor = valorLeido.trim();
    if (!valor) return;

    const candidatos = new Set<string>([valor]);
    const token = valor.match(/AS-QR-[A-Za-z0-9-]+/);
    if (token) candidatos.add(token[0]);
    const codigo = valor.match(/AS-\d{4}/);
    if (codigo) candidatos.add(codigo[0]);

    const normalizados = new Set([...candidatos].map((c) => c.toLowerCase()));
    const encontrada = this.tienda
      .clientas()
      .find(
        (c) =>
          normalizados.has(c.tokenQr.toLowerCase()) ||
          normalizados.has(c.id.toLowerCase()) ||
          normalizados.has(c.codigo.toLowerCase())
      );

    if (encontrada) {
      this.cerrarEscanerQr();
      this.seleccionarClienta(encontrada);
      this.pestanaActiva.set('atenciones');
      this.mostrarAviso(
        true,
        `Código confirmado con éxito — Clienta: ${encontrada.nombreCompleto} (${encontrada.codigo}) · Tel: ${encontrada.telefono}`
      );
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 80);
      return;
    }

    // Si el QR no es de una clienta registrada, avisa sin cerrar la cámara.
    if (this.ultimoCodigoRechazado !== valor) {
      this.ultimoCodigoRechazado = valor;
      this.errorEscanerQr.set(
        `Ese QR no pertenece a una clienta registrada (${valor.slice(0, 40)}). Intenta con otro o búscala manualmente.`
      );
      setTimeout(() => {
        if (this.ultimoCodigoRechazado === valor) {
          this.ultimoCodigoRechazado = '';
        }
      }, 3000);
    }
  }

  buscarClientaManualmente(): void {
    this.cerrarEscanerQr();
    this.pestanaActiva.set('atenciones');
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 80);
  }

  cerrarEscanerQr(): void {
    if (this.intervaloQr) {
      clearInterval(this.intervaloQr);
      this.intervaloQr = null;
    }
    if (this.streamQr) {
      this.streamQr.getTracks().forEach((t) => t.stop());
      this.streamQr = null;
    }
    this.procesandoQr = false;
    this.iniciandoCamara.set(false);
    this.escanerQrAbierto.set(false);
  }

  confirmarYAvisarWhatsapp(reservaId: string): void {
    this.confirmarReserva(reservaId);
    const reserva = this.tienda.reservas().find((r) => r.id === reservaId);
    if (!reserva) return;
    const clienta = this.tienda.clientas().find((c) => c.id === reserva.idClienta);
    const servicio = this.tienda.servicios().find((s) => s.id === reserva.idServicio);
    const tel = (clienta?.telefono ?? '').replace(/\D/g, '');
    if (!tel) return;
    const mensaje = `🌸 ¡Hola ${clienta?.nombreCompleto ?? ''}! Tu hora en *Art de Soi* quedó *confirmada* ✨\n\n• *Servicio:* ${servicio?.nombre ?? 'Atención en estudio'}\n• *Fecha y hora:* ${this.formatearFechaHora(reserva.comienzaEn)}\n\n¡Te esperamos! 💕`;
    window.open(`https://wa.me/${tel}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener');
  }

  subirFotoServicio(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo || !this.servicioEditando()) return;
    this.limpiarPreviewFotoServicio();
    this.fotoServicioSeleccionada = archivo;
    this.fotoServicioPreview = URL.createObjectURL(archivo);
    this.mostrarAviso(true, 'Vista previa lista. La foto se subirá a Supabase al guardar el servicio.');
  }

  private limpiarPreviewFotoServicio(): void {
    if (this.fotoServicioPreview.startsWith('blob:')) URL.revokeObjectURL(this.fotoServicioPreview);
    this.fotoServicioSeleccionada = null;
    this.fotoServicioPreview = '';
  }

  private limpiarPreviewFotoGaleria(): void {
    if (this.fotoGaleriaPreview.startsWith('blob:')) URL.revokeObjectURL(this.fotoGaleriaPreview);
    this.fotoGaleriaSeleccionada = null;
    this.fotoGaleriaPreview = '';
  }

  nuevaTarjetaNombre = '';
  nuevaTarjetaCodigo = '';
  nuevaTarjetaVisitas = 5;
  nuevaTarjetaPremio = '';

  crearNuevaTarjetaPrograma(): void {
    const nombre = this.nuevaTarjetaNombre.trim();
    const codigo = this.nuevaTarjetaCodigo.trim().toUpperCase().slice(0, 4);
    const premio = this.nuevaTarjetaPremio.trim() || 'Premio sorpresa en estudio';

    if (!nombre || codigo.length < 2) {
      this.mostrarAviso(false, 'Ingresa un nombre y un código corto (ej. CEJ).');
      return;
    }

    const slug = nombre
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    if (this.tienda.programas().some((p) => p.idEspecialidad === slug || p.sufijoCodigo === codigo)) {
      this.mostrarAviso(false, 'Ya existe una tarjeta con ese nombre o código.');
      return;
    }

    this.tienda.programas.update((lista) => [
      ...lista,
      {
        idEspecialidad: slug as IdEspecialidad,
        sufijoCodigo: codigo as 'UNA' | 'FAC' | 'MAS' | 'BEL',
        nombre,
        subtitulo: `Acumula sellos en ${nombre}`,
        visitasRequeridas: Math.max(2, Number(this.nuevaTarjetaVisitas) || 5),
        tituloRecompensa: premio,
        descripcionRecompensa: premio,
        categoriasIncluidas: [slug as never],
      },
    ]);

    this.nuevaTarjetaNombre = '';
    this.nuevaTarjetaCodigo = '';
    this.nuevaTarjetaVisitas = 5;
    this.nuevaTarjetaPremio = '';
    this.mostrarAviso(true, `Tarjeta "${nombre}" creada.`);
  }

  guardarDatosTransferencia(): void {
    const actual = this.tienda.configuracionApp();
    this.tienda.actualizarConfiguracionApp({
      datosTransferencia: { ...actual.datosTransferencia },
    });
    this.mostrarAviso(true, 'Datos de transferencia guardados.');
  }

  promoEditandoId: string | null = null;
  promoTitulo = '';
  promoDescripcion = '';
  promoEtiqueta = 'Promoción';
  promoPrecioOriginalInput = '';
  promoPrecioOfertaInput = '';

  editarPromocion(p: Promocion): void {
    this.promoEditandoId = p.id;
    this.promoTitulo = p.titulo;
    this.promoDescripcion = p.descripcion;
    this.promoEtiqueta = p.etiqueta;
    this.promoPrecioOriginalInput = this.normalizarPrecioPromocion(p.precioOriginalTexto);
    this.promoPrecioOfertaInput = this.normalizarPrecioPromocion(p.precioPromoTexto);
  }

  limpiarFormPromocion(): void {
    this.promoEditandoId = null;
    this.promoTitulo = '';
    this.promoDescripcion = '';
    this.promoEtiqueta = 'Promoción';
    this.promoPrecioOriginalInput = '';
    this.promoPrecioOfertaInput = '';
  }

  alEscribirPrecioPromocion(campo: 'original' | 'oferta', valor: string): void {
    const normalizado = this.normalizarPrecioPromocion(valor);
    if (campo === 'original') this.promoPrecioOriginalInput = normalizado;
    else this.promoPrecioOfertaInput = normalizado;
  }

  private normalizarPrecioPromocion(valor: string): string {
    const digitos = valor.replace(/\D/g, '');
    return digitos ? Number(digitos).toLocaleString('es-CL') : '';
  }

  async guardarPromocion(): Promise<void> {
    if (!this.promoTitulo.trim()) {
      this.mostrarAviso(false, 'Ingresa el título de la promoción.');
      return;
    }
    const precioOferta = Number(this.promoPrecioOfertaInput.replace(/\D/g, '')) || 0;
    if (precioOferta <= 0) {
      this.mostrarAviso(false, 'Ingresa un precio promocional mayor que cero.');
      return;
    }
    const precioOriginal = Number(this.promoPrecioOriginalInput.replace(/\D/g, '')) || 0;
    if (precioOriginal > 0 && precioOferta >= precioOriginal) {
      this.mostrarAviso(false, 'El precio promocional debe ser menor que el precio original.');
      return;
    }
    const precioOriginalTexto = precioOriginal > 0 ? formatearClp(precioOriginal) : '';
    const precioPromoTexto = formatearClp(precioOferta);
    const anterior = this.tienda.promociones().find((p) => p.id === this.promoEditandoId);
    const promo: Promocion = {
      id: this.promoEditandoId ?? `promo-${Date.now()}`,
      titulo: this.promoTitulo.trim(),
      descripcion: this.promoDescripcion.trim(),
      etiqueta: this.promoEtiqueta.trim() || 'Promoción',
      precioOriginalTexto,
      precioPromoTexto,
      condiciones: anterior?.condiciones ?? 'Sujeto a disponibilidad de agenda.',
      vigencia: anterior?.vigencia ?? 'Cupos limitados',
      activa: anterior?.activa ?? true,
      comienzaEn: anterior?.comienzaEn,
      terminaEn: anterior?.terminaEn,
    };
    const guardado = await this.tienda.guardarPromocionEnSupabase(promo);
    if (!guardado.exito) {
      this.mostrarAviso(false, `No se guardó la promoción: ${guardado.mensaje ?? 'error de conexión'}`);
      return;
    }
    const promocionGuardada = { ...promo, id: guardado.id ?? promo.id };
    this.tienda.promociones.update((lista) => [
      promocionGuardada,
      ...lista.filter((p) => p.id !== this.promoEditandoId && p.id !== promocionGuardada.id),
    ]);
    this.mostrarAviso(true, this.promoEditandoId ? 'Promoción actualizada.' : 'Promoción creada.');
    this.limpiarFormPromocion();
  }

  async alternarPromocion(id: string): Promise<void> {
    const promocion = this.tienda.promociones().find((p) => p.id === id);
    if (!promocion) return;
    const res = await this.tienda.cambiarEstadoPromocion(id, !promocion.activa);
    if (!res.exito) this.mostrarAviso(false, `No se actualizó la promoción: ${res.mensaje ?? ''}`);
  }

  async eliminarPromocion(id: string): Promise<void> {
    const res = await this.tienda.borrarPromocion(id);
    this.mostrarAviso(res.exito, res.exito ? 'Promoción eliminada.' : `No se eliminó la promoción: ${res.mensaje ?? ''}`);
  }

  enviarAtencion(): void {
    const cli = this.clientaSeleccionada();
    if (!cli) return;
    const res = this.tienda.registrarAtencion({
      idClienta: cli.id,
      idServicio: this.idServicioAtencion,
      idPago: this.idPagoAtencion,
      fechaRealizada: this.fechaAtencion,
      notas: this.notasAtencion,
    });
    this.mostrarAviso(res.exito, res.mensaje);
    if (res.exito) {
      this.notasAtencion = '';
      this.idPagoAtencion = this.tienda.pagosValidadosDeClienta(cli.id)[0]?.id ?? '';
    }
  }

  canjearPremio(idTarjeta: string): void {
    const res = this.tienda.canjearRecompensa(idTarjeta, true);
    this.mostrarAviso(res.exito, res.mensaje);
  }

  abrirCorreccion(idTarjeta: string): void {
    this.idTarjetaCorrigiendo.set(idTarjeta);
    this.motivoCorreccion = '';
  }

  confirmarCorreccion(idTarjeta: string): void {
    const res = this.tienda.corregirUltimoSello(idTarjeta, this.motivoCorreccion);
    this.mostrarAviso(res.exito, res.mensaje);
    if (res.exito) {
      this.idTarjetaCorrigiendo.set(null);
      this.motivoCorreccion = '';
    }
  }

  crearClienta(): void {
    const res = this.tienda.registrarClienta({
      nombreCompleto: this.nombreNuevaClienta,
      telefono: this.telefonoNuevaClienta,
      correo: this.correoNuevaClienta,
    });
    this.mostrarAviso(res.exito, res.mensaje);
    if (res.exito && res.datos) {
      this.nombreNuevaClienta = '';
      this.telefonoNuevaClienta = '';
      this.correoNuevaClienta = '';
      this.idClientaSeleccionada.set(res.datos.id);
    }
  }

  regenerarQr(idClienta: string): void {
    const res = this.tienda.regenerarQrClienta(idClienta);
    this.mostrarAviso(res.exito, res.mensaje);
  }

  irARegistrarVisita(cli: Clienta): void {
    this.seleccionarClienta(cli);
    this.pestanaActiva.set('atenciones');
  }

  actualizarVisitasPrograma(idEspecialidad: IdEspecialidad, visitas: number): void {
    const valor = Number(visitas);
    if (valor >= 2 && valor <= 12) {
      this.tienda.actualizarConfiguracionPrograma(idEspecialidad, { visitasRequeridas: valor });
    }
  }

  actualizarRecompensaPrograma(idEspecialidad: IdEspecialidad, tituloRecompensa: string): void {
    this.tienda.actualizarConfiguracionPrograma(idEspecialidad, { tituloRecompensa });
  }

  abrirFormularioNuevoServicio(): void {
    this.limpiarPreviewFotoServicio();
    this.categoriaNuevaTexto = '';
    this.precioInput = '';
    this.precioAproximado = false;
    this.duracionMinutosInput = 60;
    this.beneficiosTexto = 'Beneficio por definir';
    this.servicioEditando.set({
      id: `srv-${Date.now()}`,
      nombre: '',
      categoria: 'faciales',
      especialidadFidelizacion: null,
      descripcion: '',
      beneficios: ['Beneficio por definir'],
      duracionTexto: '60 min',
      duracionMinutos: 60,
      precioTexto: '[Precio por definir]',
      precioClp: 0,
      precioAproximado: false,
      cuidadoPrevio: 'Por definir',
      cuidadoPosterior: 'Por definir',
      imagenUrl: '',
      destacado: false,
      activo: true,
    });
  }

  editarServicio(srv: Servicio): void {
    this.limpiarPreviewFotoServicio();
    this.categoriaNuevaTexto = '';
    const monto = srv.precioClp ?? Number(srv.precioTexto.replace(/\D/g, ''));
    this.precioInput = monto > 0 ? monto.toLocaleString('es-CL') : '';
    this.precioAproximado = Boolean(srv.precioAproximado || srv.precioTexto.toLowerCase().includes('aprox'));
    this.duracionMinutosInput = srv.duracionMinutos ?? null;
    this.beneficiosTexto = srv.beneficios.join('\n');
    this.servicioEditando.set({ ...srv, beneficios: [...srv.beneficios] });
  }

  cancelarEdicionServicio(): void {
    this.limpiarPreviewFotoServicio();
    this.servicioEditando.set(null);
  }

  alEscribirPrecio(valor: string): void {
    const digitos = valor.replace(/\D/g, '');
    if (!digitos) {
      this.precioInput = '';
      return;
    }
    this.precioInput = Number(digitos).toLocaleString('es-CL');
  }

  async guardarFormularioServicio(): Promise<void> {
    const form = this.servicioEditando();
    if (!form) return;
    if (this.subiendoFotoServicio()) return;
    const imagenAnterior = form.imagenUrl;
    if (/^data:/i.test(imagenAnterior) && !this.fotoServicioSeleccionada) {
      this.mostrarAviso(false, 'Vuelve a seleccionar esta foto para guardarla en Supabase Storage.');
      return;
    }
    if (!form.nombre.trim()) {
      this.mostrarAviso(false, 'Ingresa el nombre del servicio antes de guardar.');
      return;
    }
    if (form.categoria === '__nueva__') {
      const nueva = this.categoriaNuevaTexto.trim().toLowerCase();
      if (!nueva) {
        this.mostrarAviso(false, 'Escribe el nombre de la nueva categoría (ej: Cejas).');
        return;
      }
      form.categoria = nueva;
    }

    const monto = Number(this.precioInput.replace(/\D/g, '')) || 0;
    form.precioClp = monto;
    form.precioAproximado = this.precioAproximado;
    form.precioTexto =
      monto > 0
        ? `$${monto.toLocaleString('es-CL')}${this.precioAproximado ? ' aprox.' : ''}`
        : '[Precio por definir]';

    if (this.duracionMinutosInput && this.duracionMinutosInput > 0) {
      form.duracionMinutos = this.duracionMinutosInput;
      form.duracionTexto = `${this.duracionMinutosInput} min`;
    }

    form.descripcion = form.descripcion.trim() || form.nombre.trim();

    form.imagenUrl = form.imagenUrl.trim();
    if (this.fotoServicioSeleccionada) {
      this.subiendoFotoServicio.set(true);
      const subida = await this.tienda.subirImagenAdmin(this.fotoServicioSeleccionada, 'servicios');
      if (!subida.exito || !subida.datos) {
        this.subiendoFotoServicio.set(false);
        this.mostrarAviso(false, subida.mensaje);
        return;
      }
      form.imagenUrl = subida.datos.ruta;
      this.limpiarPreviewFotoServicio();
    }
    if (!form.imagenUrl) {
      this.mostrarAviso(false, 'Selecciona una foto desde el dispositivo para el servicio.');
      return;
    }
    this.subiendoFotoServicio.set(true);
    form.beneficios = this.beneficiosTexto
      .split('\n')
      .map((b) => b.trim())
      .filter(Boolean);
    if (form.beneficios.length === 0) {
      form.beneficios = ['Beneficio por definir'];
    }
    form.cuidadoPrevio = form.cuidadoPrevio?.trim() || 'Por definir';
    form.cuidadoPosterior = form.cuidadoPosterior?.trim() || 'Por definir';

    const resultado = await this.tienda.guardarServicio(form);
    this.subiendoFotoServicio.set(false);
    if (!resultado.exito) {
      this.mostrarAviso(false, `No se guardó el servicio: ${resultado.mensaje}`);
      return;
    }
    if (imagenAnterior && imagenAnterior !== form.imagenUrl) void this.tienda.eliminarImagenAdmin(imagenAnterior);
    this.servicioEditando.set(null);
    this.limpiarPreviewFotoServicio();
    this.mostrarAviso(true, `Servicio "${form.nombre}" guardado correctamente.`);
  }

  async eliminarServicio(srv: Servicio): Promise<void> {
    const confirmado = window.confirm(
      `¿Eliminar el servicio "${srv.nombre}"? Esta acción no se puede deshacer.`
    );
    if (!confirmado) return;

    const res = await this.tienda.eliminarServicio(srv.id);
    this.mostrarAviso(res.exito, res.mensaje);
    if (res.exito && this.servicioEditando()?.id === srv.id) this.servicioEditando.set(null);
  }

  async alternarServicio(srv: Servicio): Promise<void> {
    const res = await this.tienda.alternarVisibilidadServicio(srv.id);
    this.mostrarAviso(res.exito, res.mensaje);
  }

  restaurarDemo(): void {
    this.tienda.restaurarDatosDemo();
    this.idClientaSeleccionada.set(this.tienda.clientas()[0]?.id ?? null);
    this.mostrarAviso(true, 'Datos de demostración restaurados.');
  }

  obtenerNombreClienta(idClienta: string): string {
    return this.tienda.clientas().find((c) => c.id === idClienta)?.nombreCompleto ?? 'Clienta';
  }

  obtenerNombreServicio(idServicio: string): string {
    return this.tienda.obtenerServicio(idServicio)?.nombre ?? 'Servicio';
  }

  casillas(cantidad: number): number[] {
    return Array.from({ length: cantidad }, (_, i) => i);
  }

  /* ----------------------------- Reservas ----------------------------- */

  async confirmarReserva(id: string): Promise<void> {
    this.mostrarRes(await this.tienda.confirmarReserva(id));
  }

  async esperarAbono(id: string): Promise<void> {
    this.mostrarRes(await this.tienda.marcarReservaEsperaAbono(id));
  }

  async cancelarReserva(id: string): Promise<void> {
    this.mostrarRes(await this.tienda.cancelarReserva(id, this.motivoCancelacion, true));
    this.motivoCancelacion = '';
  }

  async finalizarReserva(id: string): Promise<void> {
    this.mostrarRes(await this.tienda.finalizarReserva(id));
  }

  async noShowReserva(id: string): Promise<void> {
    this.mostrarRes(await this.tienda.marcarReservaNoShow(id));
  }

  /* ------------------------------ Pagos ------------------------------- */

  validarPago(id: string): void {
    this.mostrarRes(this.tienda.validarPago(id));
  }

  rechazarPago(id: string): void {
    this.mostrarRes(this.tienda.rechazarPago(id, this.notaRevision));
    this.notaRevision = '';
  }

  duplicarPago(id: string): void {
    this.mostrarRes(this.tienda.marcarPagoDuplicado(id));
  }

  registrarExcedente(idPago: string, opcion: 'credit' | 'refund'): void {
    this.mostrarRes(this.tienda.resolverExcedente(idPago, opcion));
  }

  /* ------------------------------ Agenda ------------------------------ */

  async guardarBloqueo(): Promise<void> {
    if (!this.bloqueoDesde || !this.bloqueoHasta) {
      this.mostrarAviso(false, 'Indica el inicio y el término del bloqueo.');
      return;
    }
    const res = await this.tienda.bloquearFecha({
      comienzaEn: new Date(this.bloqueoDesde).toISOString(),
      terminaEn: new Date(this.bloqueoHasta).toISOString(),
      motivo: this.motivoBloqueo,
    });
    this.mostrarRes(res);
    if (res.exito) {
      this.motivoBloqueo = '';
      this.bloqueoDesde = '';
      this.bloqueoHasta = '';
    }
  }

  async eliminarBloqueo(id: string): Promise<void> {
    this.mostrarRes(await this.tienda.eliminarFechaBloqueada(id));
  }

  /* ------------------------------ Regalos ----------------------------- */

  abrirRegalo(idTarjeta: string): void {
    this.tarjetaRegalando.set(idTarjeta);
    this.destinatariaRegalo = '';
    this.notaRegalo = '';
  }

  confirmarRegalo(): void {
    const idTarjeta = this.tarjetaRegalando();
    if (!idTarjeta) return;
    const res = this.tienda.crearRegalo(idTarjeta, this.destinatariaRegalo, this.notaRegalo);
    this.mostrarAviso(res.exito, res.mensaje);
    if (res.exito) {
      this.tarjetaRegalando.set(null);
      this.destinatariaRegalo = '';
      this.notaRegalo = '';
    }
  }

  canjearRegalo(id: string): void {
    this.mostrarRes(this.tienda.canjearRegalo(id, this.nombrePersonaCanje));
    this.nombrePersonaCanje = '';
  }

  cancelarRegalo(id: string): void {
    this.mostrarRes(this.tienda.cancelarRegalo(id, 'Cancelado desde el panel.'));
  }

  /* --------------------------- Consentimientos ----------------------- */

  otorgarConsentimiento(finalidad: FinalidadConsentimiento, otorgado: boolean): void {
    const cli = this.clientaSeleccionada();
    if (!cli) return;
    const res = this.tienda.registrarConsentimiento({
      idClienta: cli.id,
      finalidad,
      otorgado,
      origen: 'panel_admin',
    });
    this.mostrarAviso(res.exito, res.mensaje);
  }

  /* --------------------------- Configuración -------------------------- */

  guardarConfiguracion(): void {
    this.tienda.actualizarConfiguracionApp(this.formConfig);
    this.mostrarAviso(true, 'Configuración guardada.');
  }

  async cambiarVisibilidadTestimonio(id: string): Promise<void> {
    const res = await this.tienda.actualizarVisibilidadTestimonio(id);
    this.mostrarRes(res);
  }

  editarTestimonio(item: Testimonio): void { this.testimonioEditando.set({ ...item }); }
  editarPregunta(item: PreguntaFrecuente): void { this.preguntaEditando.set({ ...item }); }
  editarImagenGaleria(item: ImagenGaleria): void {
    this.limpiarPreviewFotoGaleria();
    this.imagenGaleriaEditando.set({ ...item });
  }

  async cambiarHorario(horario: import('../modelos').HorarioAtencion, campo: 'abreALas' | 'cierraALas', valor: string): Promise<void> {
    const res = await this.tienda.guardarHorario({ ...horario, [campo]: valor });
    this.mostrarRes(res);
  }

  async alternarHorario(diaSemana: number): Promise<void> {
    const actual = this.tienda.horarios().find((h) => h.diaSemana === diaSemana);
    if (!actual) return;
    this.mostrarRes(await this.tienda.guardarHorario({ ...actual, estaAbierto: !actual.estaAbierto }));
  }

  async guardarTestimonioAdmin(): Promise<void> {
    const item = this.testimonioEditando();
    if (!item) return;
    const res = await this.tienda.guardarTestimonio(item);
    this.mostrarRes(res);
    if (res.exito) this.testimonioEditando.set(null);
  }

  async borrarTestimonio(id: string): Promise<void> {
    this.mostrarRes(await this.tienda.eliminarTestimonio(id));
  }

  nuevaPregunta(): void {
    this.preguntaEditando.set({ id: '', categoria: 'General', pregunta: '', respuesta: '', publicada: true });
  }

  async guardarPreguntaAdmin(): Promise<void> {
    const item = this.preguntaEditando();
    if (!item) return;
    const res = await this.tienda.guardarPregunta(item);
    this.mostrarRes(res);
    if (res.exito) this.preguntaEditando.set(null);
  }

  async borrarPregunta(id: string): Promise<void> {
    this.mostrarRes(await this.tienda.eliminarPregunta(id));
  }

  nuevaImagenGaleria(): void {
    this.limpiarPreviewFotoGaleria();
    this.imagenGaleriaEditando.set({ id: '', titulo: '', categoria: 'faciales', imagenUrl: '', autorizada: true, publicada: true });
  }

  cancelarImagenGaleria(): void {
    this.limpiarPreviewFotoGaleria();
    this.imagenGaleriaEditando.set(null);
  }

  seleccionarFotoGaleria(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo || !this.imagenGaleriaEditando()) return;
    this.limpiarPreviewFotoGaleria();
    this.fotoGaleriaSeleccionada = archivo;
    this.fotoGaleriaPreview = URL.createObjectURL(archivo);
  }

  async guardarImagenGaleriaAdmin(): Promise<void> {
    const item = this.imagenGaleriaEditando();
    if (!item) return;
    if (this.subiendoFotoGaleria()) return;
    const imagenAnterior = item.imagenUrl;
    if (this.fotoGaleriaSeleccionada) {
      this.subiendoFotoGaleria.set(true);
      const subida = await this.tienda.subirImagenAdmin(this.fotoGaleriaSeleccionada, 'galeria');
      if (!subida.exito || !subida.datos) {
        this.subiendoFotoGaleria.set(false);
        this.mostrarRes(subida);
        return;
      }
      item.imagenUrl = subida.datos.ruta;
      this.limpiarPreviewFotoGaleria();
    }
    this.subiendoFotoGaleria.set(true);
    const res = await this.tienda.guardarImagenGaleria(item);
    this.subiendoFotoGaleria.set(false);
    this.mostrarRes(res);
    if (res.exito) {
      if (imagenAnterior && imagenAnterior !== item.imagenUrl) void this.tienda.eliminarImagenAdmin(imagenAnterior);
      this.cancelarImagenGaleria();
    }
  }

  async borrarImagenGaleria(id: string): Promise<void> {
    this.mostrarRes(await this.tienda.eliminarImagenGaleria(id));
  }

  async guardarDireccionAdmin(): Promise<void> {
    this.mostrarRes(await this.tienda.guardarDireccion(this.formDireccion));
  }

  private mostrarRes(res: { exito: boolean; mensaje: string }): void {
    this.mostrarAviso(res.exito, res.mensaje);
  }

  private mostrarAviso(exito: boolean, mensaje: string): void {
    this.estadoExito.set(exito);
    this.mensajeEstado.set(mensaje);
  }
}
