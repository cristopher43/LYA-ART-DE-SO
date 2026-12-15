import { Injectable, computed, inject, signal } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import {
  DbEspecialidad,
  DbHorarioAtencion,
  DbImagenGaleria,
  DbPreguntaFrecuente,
  DbPromocion,
  DbServicio,
  DbTarjetaFidelizacion,
  DbTestimonio,
} from './core/database.types';
import { SupabaseService } from './core/supabase.service';
import { NotificacionService } from './core/notificacion.service';
import {
  ATENCIONES_INICIALES,
  CLIENTAS_INICIALES,
  CONFIGURACION_APP_INICIAL,
  CONFIGURACION_INICIAL,
  CONSENTIMIENTOS_INICIALES,
  FECHAS_BLOQUEADAS_INICIALES,
  GALERIA_INICIAL,
  HISTORIAL_INICIAL,
  HORARIOS_INICIALES,
  MOVIMIENTOS_SALDO_INICIALES,
  PAGOS_INICIALES,
  PREGUNTAS_INICIALES,
  PROGRAMAS_INICIALES,
  PROMOCIONES_INICIALES,
  REGALOS_INICIALES,
  RESERVAS_INICIALES,
  SERVICIOS_INICIALES,
  TARJETAS_INICIALES,
  TESTIMONIOS_INICIALES,
} from './datos-iniciales';
import {
  Atencion,
  CategoriaCatalogo,
  Clienta,
  ConfiguracionApp,
  ConfiguracionSitio,
  Consentimiento,
  EstadoMovimientoSaldo,
  FechaBloqueada,
  FinalidadConsentimiento,
  HorarioAtencion,
  IdEspecialidad,
  ImagenGaleria,
  MetodoPago,
  MovimientoSaldo,
  Pago,
  PreguntaFrecuente,
  ProgramaFidelizacion,
  Promocion,
  RegaloRecompensa,
  RegistroActividad,
  Reserva,
  ResumenSaldo,
  Sello,
  Servicio,
  TarjetaFidelizacion,
  Testimonio,
} from './modelos';
import { DIAS_SEMANA, formatearClp, sumarDias, sumarMinutos } from './core/formato';

const CLAVE_ALMACENAMIENTO = 'ali_beauty_estado_es_v2';
const CLAVE_SESION_CLIENTA = 'ali_beauty_sesion_clienta';

interface EstadoPersistido {
  configuracion: ConfiguracionSitio;
  configuracionApp: ConfiguracionApp;
  programas: ProgramaFidelizacion[];
  servicios: Servicio[];
  clientas: Clienta[];
  tarjetas: TarjetaFidelizacion[];
  atenciones: Atencion[];
  promociones: Promocion[];
  testimonios: Testimonio[];
  galeria: ImagenGaleria[];
  preguntas: PreguntaFrecuente[];
  registros: RegistroActividad[];
  reservas: Reserva[];
  pagos: Pago[];
  movimientos: MovimientoSaldo[];
  regalos: RegaloRecompensa[];
  consentimientos: Consentimiento[];
  horarios: HorarioAtencion[];
  fechasBloqueadas: FechaBloqueada[];
}

export interface ResultadoOperacion<T = unknown> {
  exito: boolean;
  mensaje: string;
  datos?: T;
}

@Injectable({ providedIn: 'root' })
export class TiendaAli {
  private readonly supabase = inject(SupabaseService);
  private readonly notificacion = inject(NotificacionService);
  private readonly estadoInicial = this.cargarEstado();
  private canalContenidoPublico: RealtimeChannel | null = null;
  private temporizadorRefrescoContenido: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (this.supabase.habilitado) {
      void this.cargarPublicoDesdeSupabase();
      this.escucharContenidoPublicoEnVivo();
      void this.iniciarSesionSupabase();
    }
  }

  readonly configuracion = signal<ConfiguracionSitio>(this.estadoInicial.configuracion);
  readonly configuracionApp = signal<ConfiguracionApp>(this.estadoInicial.configuracionApp);
  readonly programas = signal<ProgramaFidelizacion[]>(this.estadoInicial.programas);
  readonly servicios = signal<Servicio[]>(this.estadoInicial.servicios);
  readonly clientas = signal<Clienta[]>(this.estadoInicial.clientas);
  readonly tarjetas = signal<TarjetaFidelizacion[]>(this.estadoInicial.tarjetas);
  readonly atenciones = signal<Atencion[]>(this.estadoInicial.atenciones);
  readonly promociones = signal<Promocion[]>(this.estadoInicial.promociones);
  readonly testimonios = signal<Testimonio[]>(this.estadoInicial.testimonios);
  readonly galeria = signal<ImagenGaleria[]>(this.estadoInicial.galeria);
  readonly preguntas = signal<PreguntaFrecuente[]>(this.estadoInicial.preguntas);
  readonly registros = signal<RegistroActividad[]>(this.estadoInicial.registros);
  readonly reservas = signal<Reserva[]>(this.estadoInicial.reservas);
  readonly pagos = signal<Pago[]>(this.estadoInicial.pagos);
  readonly movimientos = signal<MovimientoSaldo[]>(this.estadoInicial.movimientos);
  readonly regalos = signal<RegaloRecompensa[]>(this.estadoInicial.regalos);
  readonly consentimientos = signal<Consentimiento[]>(this.estadoInicial.consentimientos);
  readonly horarios = signal<HorarioAtencion[]>(this.estadoInicial.horarios);
  readonly fechasBloqueadas = signal<FechaBloqueada[]>(this.estadoInicial.fechasBloqueadas);
  /** Rangos ocupados (reservas + bloqueos) leídos desde Supabase para la agenda pública. */
  readonly rangosOcupados = signal<{ comienzaEn: string; terminaEn: string }[]>([]);

  readonly idClientaActiva = signal<string | null>(this.leerSesionClienta());
  readonly adminAutenticado = signal<boolean>(false);

  urlImagenPublica(ruta: string | null | undefined): string {
    return this.supabase.urlImagenSitio(ruta);
  }

  async subirImagenAdmin(
    archivo: File,
    carpeta: 'servicios' | 'galeria'
  ): Promise<ResultadoOperacion<{ ruta: string; url: string }>> {
    if (!this.supabase.habilitado || !this.adminAutenticado()) {
      return { exito: false, mensaje: 'Inicia sesión como administradora para subir imágenes.' };
    }
    try {
      const datos = await this.supabase.subirImagenSitio(archivo, carpeta);
      return { exito: true, mensaje: 'Imagen subida a Supabase.', datos };
    } catch (error) {
      return { exito: false, mensaje: `No se pudo subir la imagen a Supabase: ${error instanceof Error ? error.message : 'error desconocido'}` };
    }
  }

  async eliminarImagenAdmin(ruta: string): Promise<void> {
    if (!this.supabase.habilitado || !this.adminAutenticado() || !ruta || /^(https?:|data:|blob:)/i.test(ruta)) return;
    await this.supabase.client.storage.from(this.supabase.bucketImagenesSitio).remove([ruta]);
  }

  /** Precios y duraciones demo mientras se cargan los valores reales en Supabase. */
  private readonly preciosDemo: Record<string, { precio: number; duracion: number }> = {
    'srv-facial-limpieza': { precio: 35000, duracion: 60 },
    'srv-facial-hidratacion': { precio: 32000, duracion: 60 },
    'srv-facial-exfoliacion': { precio: 30000, duracion: 50 },
    'srv-facial-antiedad': { precio: 40000, duracion: 75 },
    'srv-masaje-facial': { precio: 25000, duracion: 45 },
    'srv-masaje-corporal': { precio: 30000, duracion: 60 },
    'srv-pestanas': { precio: 28000, duracion: 75 },
    'srv-maquillaje': { precio: 30000, duracion: 60 },
    'srv-unas-manicure': { precio: 25000, duracion: 90 },
  };

  readonly serviciosActivos = computed(() => this.servicios().filter((s) => s.activo));

  readonly serviciosDestacados = computed(() =>
    this.servicios().filter((s) => s.activo && s.destacado)
  );

  readonly promocionesActivas = computed(() =>
    this.promociones().filter((p) => p.activa)
  );

  readonly testimoniosAutorizados = computed(() =>
    this.testimonios().filter((t) => t.autorizado)
  );

  readonly galeriaAutorizada = computed(() =>
    this.galeria().filter((g) => g.autorizada)
  );
  readonly horarioAtencionTexto = computed(() => {
    const texto = this.horarios()
      .filter((h) => h.estaAbierto)
      .sort((a, b) => a.diaSemana - b.diaSemana)
      .map((h) => `${DIAS_SEMANA[h.diaSemana]} ${h.abreALas ?? ''}–${h.cierraALas ?? ''}`.trim())
      .join(' · ');
    return texto || (this.supabase.habilitado ? 'Horario no disponible' : this.configuracion().horarios);
  });

  readonly clientaActiva = computed(() => {
    const id = this.idClientaActiva();
    if (!id) return null;
    return this.clientas().find((c) => c.id === id) ?? null;
  });

  readonly reservasPendientes = computed(() =>
    this.reservas()
      .filter((r) => r.estado === 'requested' || r.estado === 'awaiting_deposit')
      .sort((a, b) => a.comienzaEn.localeCompare(b.comienzaEn))
  );

  readonly pagosPendientes = computed(() =>
    this.pagos()
      .filter((p) => p.estado === 'pending_review')
      .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn))
  );

  readonly estadisticasAdmin = computed(() => {
    const lista = this.tarjetas();
    return {
      totalClientas: this.clientas().length,
      totalAtenciones: this.atenciones().filter((a) => a.estado === 'confirmed').length,
      tarjetasEnProgreso: lista.filter((c) => c.estado === 'active').length,
      tarjetasPendientesCanje: lista.filter((c) => c.estado === 'reward_pending').length,
      tarjetasCanjeadas: lista.filter((c) => c.estado === 'closed').length,
      reservasPendientes: this.reservasPendientes().length,
      pagosPendientes: this.pagosPendientes().length,
    };
  });

  /* ------------------------------------------------------------------ */
  /* Catálogo y contenido                                                */
  /* ------------------------------------------------------------------ */

  readonly categoriasCatalogo = computed(() => {
    const base: CategoriaCatalogo[] = ['unas', 'faciales', 'masajes', 'maquillaje', 'pestanas'];
    const extras = this.servicios()
      .map((s) => s.categoria)
      .filter((c) => !base.includes(c));
    const unicas = Array.from(new Set([...base, ...extras]));
    return unicas.map((id) => ({ id, etiqueta: this.obtenerEtiquetaCategoria(id) }));
  });

  obtenerEtiquetaCategoria(categoria: CategoriaCatalogo): string {
    const etiquetas: Record<string, string> = {
      unas: 'Uñas',
      faciales: 'Tratamientos faciales',
      masajes: 'Masajes',
      maquillaje: 'Maquillaje',
      pestanas: 'Pestañas',
    };
    if (etiquetas[categoria]) return etiquetas[categoria];
    return categoria.charAt(0).toUpperCase() + categoria.slice(1);
  }

  obtenerProgramaPorEspecialidad(idEspecialidad: IdEspecialidad): ProgramaFidelizacion {
    return (
      this.programas().find((p) => p.idEspecialidad === idEspecialidad) ??
      this.programas()[0]
    );
  }

  obtenerServicio(idServicio: string): Servicio | undefined {
    // Fallback a los datos demo: las reservas demo pueden referenciar IDs
    // anteriores mientras el catálogo real llega desde Supabase.
    return (
      this.servicios().find((s) => s.id === idServicio) ??
      SERVICIOS_INICIALES.find((s) => s.id === idServicio)
    );
  }

  obtenerClienta(idClienta: string): Clienta | undefined {
    return this.clientas().find((c) => c.id === idClienta);
  }

  precioServicio(servicio: Servicio): number {
    return servicio.precioClp ?? this.preciosDemo[servicio.id]?.precio ?? 25000;
  }

  promocionTienePrecio(texto: string): boolean {
    return Number(texto.replace(/\D/g, '')) > 0;
  }

  duracionServicio(servicio: Servicio): number {
    return servicio.duracionMinutos ?? this.preciosDemo[servicio.id]?.duracion ?? 60;
  }

  generarEnlaceWhatsapp(mensajePersonalizado?: string): string {
    const telefono =
      this.configuracionApp().telefonoWhatsapp.replace(/\D/g, '') ||
      this.configuracion().telefonoWhatsapp.replace(/\D/g, '') ||
      '56951887925';
    const mensaje =
      mensajePersonalizado ??
      'Hola, quisiera consultar disponibilidad para reservar una hora.';
    return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
  }

  generarWhatsappServicio(nombreServicio: string): string {
    return this.generarEnlaceWhatsapp(
      `Hola, me gustaría reservar una hora para el tratamiento de ${nombreServicio}. ¿Qué horarios tienes disponibles?`
    );
  }

  generarWhatsappPromocion(tituloPromocion: string): string {
    return this.generarEnlaceWhatsapp(
      `Hola, me interesa reservar la promoción "${tituloPromocion}". ¿Qué horarios tienes disponibles?`
    );
  }

  /* ------------------------------------------------------------------ */
  /* Autenticación demo                                                  */
  /* ------------------------------------------------------------------ */

  normalizarTelefono(telefono: string): string {
    const digitos = telefono.replace(/\D/g, '');
    if (digitos.startsWith('569') && digitos.length >= 11) {
      return `+${digitos}`;
    }
    if (digitos.startsWith('9') && digitos.length === 9) {
      return `+56${digitos}`;
    }
    return digitos ? `+${digitos}` : '';
  }

  buscarClienta(consulta: string): Clienta | null {
    const texto = consulta.trim().toLowerCase();
    if (!texto) return null;

    const digitos = texto.replace(/\D/g, '');
    const telefonoNormalizado = this.normalizarTelefono(consulta);
    const codigoNormalizado = consulta.trim().toUpperCase();

    return (
      this.clientas().find(
        (c) =>
          // Código exacto de clienta (AS-0001) o token QR.
          (c.codigo && c.codigo.toUpperCase() === codigoNormalizado) ||
          (c.tokenQr && c.tokenQr.toUpperCase() === codigoNormalizado) ||
          (c.correo && c.correo.toLowerCase() === texto) ||
          (telefonoNormalizado.length >= 8 && c.telefono === telefonoNormalizado) ||
          (digitos.length >= 8 && c.telefono.replace(/\D/g, '').endsWith(digitos))
      ) ?? null
    );
  }

  iniciarSesionClienta(identificador: string): ResultadoOperacion<Clienta> {
    const encontrada = this.buscarClienta(identificador);
    if (!encontrada) {
      return {
        exito: false,
        mensaje:
          'No encontramos una cuenta con ese correo o teléfono. Verifica los datos o regístrate como nueva clienta.',
      };
    }
    this.idClientaActiva.set(encontrada.id);
    try {
      localStorage.setItem(CLAVE_SESION_CLIENTA, encontrada.id);
    } catch {
      // La sesión sigue activa en memoria si el navegador bloquea el almacenamiento.
    }
    return {
      exito: true,
      mensaje: `Bienvenida, ${encontrada.nombreCompleto}.`,
      datos: encontrada,
    };
  }

  autoRegistrarClienta(entrada: {
    nombreCompleto: string;
    telefono: string;
    correo: string;
  }): ResultadoOperacion<Clienta> {
    const correoLimpio = entrada.correo.trim().toLowerCase();
    if (!correoLimpio || !correoLimpio.includes('@')) {
      return {
        exito: false,
        mensaje: 'Ingresa un correo electrónico válido (ej. tu nombre@gmail.com).',
      };
    }

    const correoDuplicado = this.clientas().find(
      (c) => c.correo?.toLowerCase() === correoLimpio
    );
    if (correoDuplicado) {
      return {
        exito: false,
        mensaje: 'Ya existe una cuenta registrada con ese correo. Ingresa desde la pestaña "Ya tengo cuenta".',
      };
    }

    const res = this.registrarClienta({
      nombreCompleto: entrada.nombreCompleto,
      telefono: entrada.telefono,
      correo: correoLimpio,
    });

    if (res.exito && res.datos) {
      this.idClientaActiva.set(res.datos.id);
      try {
        localStorage.setItem(CLAVE_SESION_CLIENTA, res.datos.id);
      } catch {
        // Ignorar si el navegador bloquea localStorage.
      }
      if (this.supabase.habilitado) {
        void this.sincronizarFichaClientaSupabase(
          res.datos.nombreCompleto,
          res.datos.telefono,
          correoLimpio
        );
      }
    }

    return res;
  }

  cerrarSesionClienta(): void {
    this.idClientaActiva.set(null);
    try {
      localStorage.removeItem(CLAVE_SESION_CLIENTA);
    } catch {
      // Ignorar errores de almacenamiento.
    }
  }

  async iniciarSesionAdmin(correo: string, clave: string): Promise<{ exito: boolean; mensaje: string }> {
    if (!this.supabase.habilitado) {
      return { exito: false, mensaje: 'El acceso administrativo requiere conexión con Supabase.' };
    }
    const email = correo.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return { exito: false, mensaje: 'Ingresa un correo electrónico válido.' };
    }
    try {
      const { data, error } = await this.supabase.client.auth.signInWithPassword({
        email,
        password: clave,
      });
      if (error) throw error;
      const autorizado = await this.verificarPerfilAdministrador(data.user.id);
      if (!autorizado) {
        await this.supabase.client.auth.signOut();
        return { exito: false, mensaje: 'Esta cuenta no tiene permisos de administración.' };
      }
      return { exito: true, mensaje: '' };
    } catch {
      this.adminAutenticado.set(false);
      return { exito: false, mensaje: 'Correo o contraseña incorrectos. Verifica los datos e inténtalo nuevamente.' };
    }
  }

  async solicitarRecuperacionAdmin(correo: string): Promise<{ exito: boolean; mensaje: string }> {
    if (!this.supabase.habilitado) {
      return { exito: false, mensaje: 'La recuperación requiere conexión con Supabase.' };
    }
    const email = correo.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return { exito: false, mensaje: 'Ingresa el correo de la cuenta administradora.' };
    }

    try {
      const { error } = await this.supabase.client.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/restablecer-contrasena`,
      });
      if (error) {
        const mensaje = error.message.toLowerCase();
        if (mensaje.includes('rate limit') || mensaje.includes('over_email_send_rate_limit')) {
          return {
            exito: false,
            mensaje: 'Supabase limitó temporalmente el envío de correos. Espera un rato y vuelve a intentarlo.',
          };
        }
        return { exito: false, mensaje: 'No se pudo enviar el correo de recuperación. Inténtalo más tarde.' };
      }
      return {
        exito: true,
        mensaje: 'Si el correo pertenece a una cuenta administradora, recibirás un enlace para crear una contraseña nueva.',
      };
    } catch {
      return { exito: false, mensaje: 'No se pudo enviar el correo de recuperación. Inténtalo más tarde.' };
    }
  }

  async puedeCambiarContrasenaAdmin(): Promise<boolean> {
    if (!this.supabase.habilitado) return false;
    try {
      const { data, error } = await this.supabase.client.auth.getUser();
      if (error || !data.user) return false;
      return await this.verificarPerfilAdministrador(data.user.id);
    } catch {
      return false;
    }
  }

  async actualizarContrasenaAdmin(clave: string): Promise<{ exito: boolean; mensaje: string }> {
    if (clave.length < 8) {
      return { exito: false, mensaje: 'La contraseña debe tener al menos 8 caracteres.' };
    }
    if (!(await this.puedeCambiarContrasenaAdmin())) {
      return { exito: false, mensaje: 'El enlace no es válido o ya venció. Solicita uno nuevo desde el panel admin.' };
    }
    try {
      const { error } = await this.supabase.client.auth.updateUser({ password: clave });
      if (error) {
        return { exito: false, mensaje: 'No se pudo actualizar la contraseña. Solicita un enlace nuevo e inténtalo otra vez.' };
      }
      return { exito: true, mensaje: 'Contraseña actualizada. Ya puedes ingresar al panel administrativo.' };
    } catch {
      return { exito: false, mensaje: 'No se pudo actualizar la contraseña. Solicita un enlace nuevo e inténtalo otra vez.' };
    }
  }

  async cerrarSesionAdmin(): Promise<void> {
    this.adminAutenticado.set(false);
    try {
      await this.supabase.client.auth.signOut();
    } catch {
      // El panel queda bloqueado localmente aunque la sesión remota no responda.
    }
  }

  /* ------------------------------------------------------------------ */
  /* Fidelización                                                        */
  /* ------------------------------------------------------------------ */

  obtenerTarjetasClienta(idClienta: string): TarjetaFidelizacion[] {
    return this.tarjetas().filter((t) => t.idClienta === idClienta);
  }

  obtenerTarjetaActivaEspecialidad(
    idClienta: string,
    idEspecialidad: IdEspecialidad
  ): TarjetaFidelizacion | undefined {
    const coincidencias = this.tarjetas()
      .filter((t) => t.idClienta === idClienta && t.idEspecialidad === idEspecialidad)
      .sort((a, b) => b.numeroCiclo - a.numeroCiclo);
    return coincidencias.find((t) => t.estado !== 'closed') ?? coincidencias[0];
  }

  registrarClienta(entrada: {
    nombreCompleto: string;
    telefono: string;
    correo?: string;
  }): ResultadoOperacion<Clienta> {
    const nombreCompleto = entrada.nombreCompleto.trim();
    const telefonoNormalizado = this.normalizarTelefono(entrada.telefono);

    if (!nombreCompleto || telefonoNormalizado.length < 8) {
      return {
        exito: false,
        mensaje: 'Ingresa nombre completo y un número de teléfono válido.',
      };
    }

    const duplicada = this.clientas().find((c) => c.telefono === telefonoNormalizado);
    if (duplicada) {
      return {
        exito: false,
        mensaje: `Ya existe una clienta registrada con ese teléfono: ${duplicada.nombreCompleto} (${duplicada.codigo}).`,
        datos: duplicada,
      };
    }

    const siguienteNumero = this.clientas().length + 1;
    const codigo = `AS-${String(siguienteNumero).padStart(4, '0')}`;
    const id = `cli-${Date.now()}`;
    const ahora = new Date().toISOString();
    const sufijoToken = Math.random().toString(36).substring(2, 6).toUpperCase();

    const nuevaClienta: Clienta = {
      id,
      codigo,
      nombreCompleto,
      telefono: telefonoNormalizado,
      correo: entrada.correo?.trim() || undefined,
      fechaRegistro: ahora,
      tokenQr: `AS-QR-${String(siguienteNumero).padStart(4, '0')}-${sufijoToken}`,
    };

    const nuevasTarjetas: TarjetaFidelizacion[] = this.programas().map((programa) =>
      this.crearTarjetaEnMemoria(nuevaClienta, programa, 1)
    );

    const nuevoConsentimiento: Consentimiento = {
      id: `cons-${Date.now()}`,
      idClienta: id,
      finalidad: 'tratamiento_datos',
      otorgado: true,
      versionTextoLegal: 'v1-2026-12',
      origen: 'panel_admin',
      creadoEn: ahora,
    };

    this.clientas.update((lista) => [nuevaClienta, ...lista]);
    this.tarjetas.update((lista) => [...lista, ...nuevasTarjetas]);
    this.consentimientos.update((lista) => [nuevoConsentimiento, ...lista]);
    this.registrarLog(
      'Nueva clienta registrada',
      `${nuevaClienta.nombreCompleto} (${nuevaClienta.codigo}, ${nuevaClienta.telefono}) con 4 tarjetas iniciales.`,
      'Administración'
    );
    this.guardarEstado();

    return {
      exito: true,
      mensaje: `Clienta ${nuevaClienta.nombreCompleto} registrada con código ${nuevaClienta.codigo}.`,
      datos: nuevaClienta,
    };
  }

  regenerarQrClienta(idClienta: string): ResultadoOperacion<string> {
    const clienta = this.clientas().find((c) => c.id === idClienta);
    if (!clienta) return { exito: false, mensaje: 'Clienta no encontrada.' };

    const sufijo = Math.random().toString(36).substring(2, 6).toUpperCase();
    const nuevoToken = `AS-QR-${clienta.codigo.replace('AS-', '')}-${sufijo}`;
    this.clientas.update((lista) =>
      lista.map((c) => (c.id === idClienta ? { ...c, tokenQr: nuevoToken } : c))
    );
    this.registrarLog(
      'QR regenerado',
      `Nuevo acceso QR generado para ${clienta.nombreCompleto} (${clienta.codigo}).`,
      'Administración'
    );
    this.guardarEstado();
    return { exito: true, mensaje: 'Código QR regenerado correctamente.', datos: nuevoToken };
  }

  /**
   * Registra una atención realizada y suma el sello.
   *
   * Regla de negocio: solo se sella una atención realizada Y pagada.
   * Por eso exige un pago validado, del mismo cliente, que no haya sido
   * usado por otra atención. Una recompensa pendiente bloquea el sello.
   */

  registrarAtencion(entrada: {
    idClienta: string;
    idServicio: string;
    idPago: string;
    idReserva?: string;
    fechaRealizada: string;
    notas?: string;
    claveOperacion?: string;
  }): ResultadoOperacion<Atencion> {
    const clienta = this.clientas().find((c) => c.id === entrada.idClienta);
    const servicio = this.servicios().find((s) => s.id === entrada.idServicio);
    const pago = this.pagos().find((p) => p.id === entrada.idPago);

    if (!clienta || !servicio) {
      return { exito: false, mensaje: 'Clienta o servicio no válido.' };
    }
    if (!pago) {
      return {
        exito: false,
        mensaje: 'Debes seleccionar un pago para acreditar la atención (realizada y pagada).',
      };
    }
    if (pago.idClienta !== clienta.id) {
      return { exito: false, mensaje: 'El pago seleccionado pertenece a otra clienta.' };
    }
    if (pago.estado !== 'validated') {
      return {
        exito: false,
        mensaje: 'El pago debe estar validado por el equipo antes de sumar el sello.',
      };
    }
    if (pago.idAtencion) {
      return {
        exito: false,
        mensaje: 'Este pago ya fue aplicado a otra atención. Regístralo como duplicado si corresponde.',
      };
    }
    if (
      entrada.claveOperacion &&
      this.atenciones().some((a) => a.claveOperacion === entrada.claveOperacion)
    ) {
      return {
        exito: false,
        mensaje: 'Esta atención ya fue registrada previamente (duplicado evitado).',
      };
    }

    const idEspecialidad = servicio.especialidadFidelizacion;
    let tarjetaObjetivo: TarjetaFidelizacion | null = null;
    if (idEspecialidad) {
      tarjetaObjetivo = this.obtenerTarjetaActivaEspecialidad(clienta.id, idEspecialidad) ?? null;
      if (!tarjetaObjetivo || tarjetaObjetivo.estado === 'closed') {
        tarjetaObjetivo = this.crearNuevoCicloTarjeta(clienta, idEspecialidad);
      }

      if (tarjetaObjetivo.estado === 'reward_pending') {
        return {
          exito: false,
          mensaje: `La tarjeta ${tarjetaObjetivo.codigoTarjeta} ya está completa y pendiente de canje. Entrega la recompensa antes de sumar otra visita.`,
        };
      }
    }

    // Regla: el servicio debe estar completamente pagado, no solo el abono.
    if (entrada.idReserva) {
      const reserva = this.reservas().find((r) => r.id === entrada.idReserva);
      if (!reserva || reserva.idClienta !== clienta.id) {
        return {
          exito: false,
          mensaje: 'La reserva indicada no pertenece a esta clienta.',
        };
      }
      const totalValidado = this.pagosDeReserva(reserva.id)
        .filter((p) => p.estado === 'validated')
        .reduce((total, p) => total + p.montoClp, 0);
      if (totalValidado < reserva.precioAcordadoClp) {
        return {
          exito: false,
          mensaje: `El total validado de la reserva (${totalValidado} CLP) aún no cubre el valor del servicio (${reserva.precioAcordadoClp} CLP).`,
        };
      }
    } else {
      const montoAplicado = pago.montoAplicadoClp ?? pago.montoClp;
      if (montoAplicado < this.precioServicio(servicio)) {
        return {
          exito: false,
          mensaje: `El pago validado (${montoAplicado} CLP) no cubre el valor del servicio (${this.precioServicio(servicio)} CLP). Registra el saldo restante antes de sellar.`,
        };
      }
    }

    const idAtencion = `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const ahora = new Date().toISOString();

    const nuevaAtencion: Atencion = {
      id: idAtencion,
      idClienta: clienta.id,
      idServicio: servicio.id,
      nombreServicio: servicio.nombre,
      idEspecialidad: idEspecialidad ?? undefined,
      idTarjeta: tarjetaObjetivo?.id,
      idPago: pago.id,
      idReserva: entrada.idReserva,
      fechaRealizada: entrada.fechaRealizada,
      fechaCreacion: ahora,
      estado: 'confirmed',
      claveOperacion: entrada.claveOperacion,
    };

    const nuevoSello = {
      id: `st-${Date.now()}`,
      idAtencion,
      idServicio: servicio.id,
      nombreServicio: servicio.nombre,
      fecha: entrada.fechaRealizada,
      notas: entrada.notas?.trim() || undefined,
    };

    let sellosActualizados: Sello[] = [];
    let completada = false;
    if (tarjetaObjetivo) {
      sellosActualizados = [...tarjetaObjetivo.sellos, nuevoSello];
      completada = sellosActualizados.length >= tarjetaObjetivo.visitasRequeridas;
      this.tarjetas.update((lista) =>
        lista.map((t) =>
          t.id === tarjetaObjetivo!.id
            ? {
                ...t,
                sellos: sellosActualizados,
                estado: completada ? 'reward_pending' : 'active',
                fechaCompletada: completada ? ahora : t.fechaCompletada,
              }
            : t
        )
      );
    }

    this.atenciones.update((lista) => [nuevaAtencion, ...lista]);
    this.pagos.update((lista) =>
      lista.map((p) =>
        p.id === pago.id
          ? { ...p, idAtencion, montoAplicadoClp: p.montoAplicadoClp ?? p.montoClp }
          : p
      )
    );

    if (entrada.idReserva) {
      this.reservas.update((lista) =>
        lista.map((r) =>
          r.id === entrada.idReserva && (r.estado === 'confirmed' || r.estado === 'finished')
            ? { ...r, estado: 'finished' }
            : r
        )
      );
    }

    this.registrarLog(
      'Atención registrada',
      `${servicio.nombre} para ${clienta.nombreCompleto} (${clienta.codigo})${tarjetaObjetivo ? ` -> ${tarjetaObjetivo.codigoTarjeta} (${sellosActualizados.length}/${tarjetaObjetivo.visitasRequeridas})` : ' (sin fidelización)'}. Pago ${pago.id}.`,
      'Administración'
    );
    this.guardarEstado();

    return {
      exito: true,
      mensaje: !tarjetaObjetivo
        ? `Atención registrada para ${clienta.nombreCompleto}. Este servicio no acumula sellos.`
        : completada
          ? `¡Visita registrada! ${clienta.nombreCompleto} completó ${tarjetaObjetivo.codigoTarjeta} y tiene su recompensa disponible.`
          : `Visita registrada en ${tarjetaObjetivo.codigoTarjeta} (${sellosActualizados.length}/${tarjetaObjetivo.visitasRequeridas}).`,
      datos: nuevaAtencion,
    };
  }

  corregirUltimoSello(idTarjeta: string, motivo: string): ResultadoOperacion {
    const motivoLimpio = motivo.trim();
    if (!motivoLimpio) {
      return {
        exito: false,
        mensaje: 'Debes indicar un motivo para corregir un sello.',
      };
    }

    const tarjeta = this.tarjetas().find((t) => t.id === idTarjeta);
    if (!tarjeta || tarjeta.sellos.length === 0) {
      return { exito: false, mensaje: 'No hay sellos disponibles para corregir en esta tarjeta.' };
    }

    if (tarjeta.estado === 'closed') {
      return {
        exito: false,
        mensaje: 'No se pueden modificar sellos de una tarjeta ya canjeada.',
      };
    }

    const selloEliminado = tarjeta.sellos[tarjeta.sellos.length - 1];
    const sellosRestantes = tarjeta.sellos.slice(0, -1);

    this.tarjetas.update((lista) =>
      lista.map((t) =>
        t.id === idTarjeta
          ? {
              ...t,
              sellos: sellosRestantes,
              estado:
                sellosRestantes.length >= t.visitasRequeridas
                  ? 'reward_pending'
                  : 'active',
              fechaCompletada:
                sellosRestantes.length >= t.visitasRequeridas ? t.fechaCompletada : undefined,
            }
          : t
      )
    );

    this.atenciones.update((lista) =>
      lista.map((a) =>
        a.id === selloEliminado.idAtencion
          ? { ...a, estado: 'corrected', motivoCorreccion: motivoLimpio }
          : a
      )
    );

    this.registrarLog(
      'Sello corregido',
      `Se retiró el sello "${selloEliminado.nombreServicio}" de ${tarjeta.codigoTarjeta}. Motivo: ${motivoLimpio}`,
      'Administración'
    );
    this.guardarEstado();

    return { exito: true, mensaje: 'Sello corregido y registrado en el historial.' };
  }

  canjearRecompensa(idTarjeta: string, iniciarNuevoCiclo = true): ResultadoOperacion {
    const tarjeta = this.tarjetas().find((t) => t.id === idTarjeta);
    if (!tarjeta) return { exito: false, mensaje: 'Tarjeta no encontrada.' };
    if (tarjeta.estado === 'closed') {
      return { exito: false, mensaje: 'Esta recompensa ya fue canjeada anteriormente.' };
    }
    if (tarjeta.estado !== 'reward_pending') {
      return { exito: false, mensaje: 'La tarjeta aún no completa las visitas requeridas.' };
    }

    const ahora = new Date().toISOString();
    this.tarjetas.update((lista) =>
      lista.map((t) =>
        t.id === idTarjeta
          ? { ...t, estado: 'closed', fechaCanje: ahora, motivoCierre: 'redeemed' }
          : t
      )
    );

    const clienta = this.clientas().find((c) => c.id === tarjeta.idClienta);
    this.registrarLog(
      'Recompensa canjeada',
      `${tarjeta.codigoTarjeta} (${clienta?.nombreCompleto ?? ''}) — "${tarjeta.tituloRecompensa}" entregada.`,
      'Administración'
    );

    if (iniciarNuevoCiclo && clienta) {
      this.crearNuevoCicloTarjeta(clienta, tarjeta.idEspecialidad);
    }

    if (this.supabase.habilitado) {
      void this.supabase.client.rpc('canjear_recompensa_admin', {
        p_ciclo_id: idTarjeta,
        p_motivo: 'redeemed',
      });
    }

    this.guardarEstado();
    return {
      exito: true,
      mensaje: 'Recompensa marcada como entregada e historial conservado.',
    };
  }

  actualizarConfiguracionPrograma(
    idEspecialidad: IdEspecialidad,
    cambios: Partial<
      Pick<ProgramaFidelizacion, 'visitasRequeridas' | 'tituloRecompensa' | 'descripcionRecompensa'>
    >
  ): void {
    this.programas.update((lista) =>
      lista.map((p) => (p.idEspecialidad === idEspecialidad ? { ...p, ...cambios } : p))
    );
    this.tarjetas.update((lista) =>
      lista.map((t) => {
        if (t.idEspecialidad === idEspecialidad && t.estado === 'active') {
          const req = cambios.visitasRequeridas ?? t.visitasRequeridas;
          return {
            ...t,
            visitasRequeridas: req,
            tituloRecompensa: cambios.tituloRecompensa ?? t.tituloRecompensa,
            estado: t.sellos.length >= req ? 'reward_pending' : 'active',
          };
        }
        return t;
      })
    );
    this.registrarLog(
      'Programa actualizado',
      `Se actualizó la configuración de la tarjeta ${idEspecialidad}.`,
      'Administración'
    );
    this.guardarEstado();
  }

  async guardarServicio(servicio: Servicio): Promise<ResultadoOperacion<Servicio>> {
    let servicioGuardado = servicio;
    if (this.supabase.habilitado) {
      const resultado = await this.sincronizarServicioSupabase(servicio);
      if (!resultado.exito) return { exito: false, mensaje: resultado.mensaje };
      servicioGuardado = { ...servicio, id: resultado.id };
    }
    const existe = this.servicios().some((s) => s.id === servicioGuardado.id);
    if (existe) {
      this.servicios.update((lista) =>
        lista.map((s) => (s.id === servicioGuardado.id ? servicioGuardado : s))
      );
      this.registrarLog('Servicio actualizado', servicioGuardado.nombre, 'Administración');
    } else {
      this.servicios.update((lista) => [servicioGuardado, ...lista]);
      this.registrarLog('Servicio creado', servicioGuardado.nombre, 'Administración');
    }
    this.guardarEstado();
    return { exito: true, mensaje: 'Servicio guardado.', datos: servicioGuardado };
  }

  async alternarVisibilidadServicio(idServicio: string): Promise<ResultadoOperacion> {
    const actual = this.servicios().find((s) => s.id === idServicio);
    if (!actual) return { exito: false, mensaje: 'El servicio ya no existe.' };
    const actualizado = { ...actual, activo: !actual.activo };
    if (this.supabase.habilitado) {
      const guardado = await this.sincronizarServicioSupabase(actualizado);
      if (!guardado.exito) return { exito: false, mensaje: guardado.mensaje };
    }
    this.servicios.update((lista) =>
      lista.map((s) => (s.id === idServicio ? actualizado : s))
    );
    this.guardarEstado();
    return { exito: true, mensaje: actualizado.activo ? 'Servicio publicado.' : 'Servicio ocultado.' };
  }

  async guardarPromocionEnSupabase(promo: Promocion): Promise<{ exito: boolean; id?: string; mensaje?: string }> {
    if (!this.supabase.habilitado) return { exito: true, id: promo.id };
    const { data, error } = await this.supabase.client.rpc('guardar_promocion_admin_v2', {
      p_id: promo.id,
      p_categoria: promo.etiqueta,
      p_titulo: promo.titulo,
      p_descripcion: promo.descripcion,
      p_precio_normal_clp: Number(promo.precioOriginalTexto.replace(/\D/g, '')) || null,
      p_precio_oferta_clp: Number(promo.precioPromoTexto.replace(/\D/g, '')) || null,
      p_condiciones: promo.condiciones,
      p_comienza_en: promo.comienzaEn ?? null,
      p_termina_en: promo.terminaEn ?? null,
      p_esta_publicado: promo.activa,
    });
    return error
      ? { exito: false, mensaje: error.message }
      : { exito: true, id: String(data ?? promo.id) };
  }

  async cambiarEstadoPromocion(id: string, activa: boolean): Promise<{ exito: boolean; mensaje?: string }> {
    if (this.supabase.habilitado) {
      const { error } = await this.supabase.client.rpc('cambiar_estado_promocion_admin', {
        p_id: id,
        p_esta_publicado: activa,
      });
      if (error) return { exito: false, mensaje: error.message };
    }
    this.promociones.update((lista) => lista.map((p) => p.id === id ? { ...p, activa } : p));
    this.guardarEstado();
    return { exito: true };
  }

  async borrarPromocion(id: string): Promise<{ exito: boolean; mensaje?: string }> {
    if (this.supabase.habilitado) {
      const { error } = await this.supabase.client.rpc('eliminar_promocion_admin', { p_id: id });
      if (error) return { exito: false, mensaje: error.message };
    }
    this.promociones.update((lista) => lista.filter((p) => p.id !== id));
    this.guardarEstado();
    return { exito: true };
  }

  /**
   * Elimina un servicio del catálogo. Si ya tiene reservas o atenciones
   * asociadas se protege el historial y se sugiere ocultarlo en su lugar.
   */
  async eliminarServicio(idServicio: string): Promise<{ exito: boolean; mensaje: string }> {
    const servicio = this.servicios().find((s) => s.id === idServicio);
    if (!servicio) {
      return { exito: false, mensaje: 'El servicio ya no existe.' };
    }

    const tieneHistorial =
      this.reservas().some((r) => r.idServicio === idServicio) ||
      this.atenciones().some((a) => a.idServicio === idServicio);

    if (tieneHistorial) {
      return {
        exito: false,
        mensaje:
          'Este servicio tiene reservas o atenciones asociadas. Para cuidar el historial, puedes ocultarlo en lugar de eliminarlo.',
      };
    }

    if (this.supabase.habilitado) {
      const guardado = await this.sincronizarServicioSupabase({ ...servicio, activo: false });
      if (!guardado.exito) return { exito: false, mensaje: `No se pudo ocultar el servicio en Supabase: ${guardado.mensaje}` };
    }

    this.servicios.update((lista) => lista.filter((s) => s.id !== idServicio));
    this.registrarLog('Servicio eliminado', servicio.nombre, 'Administración');
    this.guardarEstado();
    return { exito: true, mensaje: `Servicio "${servicio.nombre}" eliminado.` };
  }

  alternarPromocion(idPromocion: string): void {
    this.promociones.update((lista) =>
      lista.map((p) => (p.id === idPromocion ? { ...p, activa: !p.activa } : p))
    );
    this.guardarEstado();
  }

  alternarAutorizacionTestimonio(idTestimonio: string): void {
    void this.actualizarVisibilidadTestimonio(idTestimonio);
  }

  async actualizarVisibilidadTestimonio(idTestimonio: string): Promise<ResultadoOperacion> {
    if (!this.supabase.habilitado || !this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora para editar opiniones.' };
    const actual = this.testimonios().find((t) => t.id === idTestimonio);
    if (!actual) return { exito: false, mensaje: 'No se encontró la opinión.' };
    const { data, error } = await this.supabase.client.from('testimonios')
      .update({ esta_publicado: !actual.autorizado }).eq('id', idTestimonio).select('id').maybeSingle();
    if (error || !data) return { exito: false, mensaje: `No se pudo guardar: ${error?.message ?? 'opinión no encontrada'}` };
    this.testimonios.update((lista) => lista.map((t) => t.id === idTestimonio ? { ...t, autorizado: !actual.autorizado } : t));
    return { exito: true, mensaje: 'Visibilidad de opinión actualizada.' };
  }

  async guardarTestimonio(entrada: Testimonio): Promise<ResultadoOperacion> {
    if (!this.supabase.habilitado || !this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora para editar opiniones.' };
    if (!entrada.nombreClienta.trim() || entrada.comentario.trim().length < 5) return { exito: false, mensaje: 'Completa el nombre y una opinión de al menos cinco caracteres.' };
    const { data, error } = await this.supabase.client.from('testimonios').update({
      nombre_autora: entrada.nombreClienta.trim(), contenido: entrada.comentario.trim(),
      calificacion: entrada.calificacion, esta_publicado: entrada.autorizado,
    }).eq('id', entrada.id).select('id').maybeSingle();
    if (error || !data) return { exito: false, mensaje: `No se pudo guardar la opinión: ${error?.message ?? 'opinión no encontrada'}` };
    this.testimonios.update((lista) => lista.map((t) => t.id === entrada.id ? { ...entrada } : t));
    return { exito: true, mensaje: 'Opinión guardada en Supabase.' };
  }

  async eliminarTestimonio(id: string): Promise<ResultadoOperacion> {
    if (!this.supabase.habilitado || !this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora para eliminar opiniones.' };
    const { data, error } = await this.supabase.client.from('testimonios').delete().eq('id', id).select('id').maybeSingle();
    if (error || !data) return { exito: false, mensaje: `No se pudo eliminar la opinión: ${error?.message ?? 'opinión no encontrada'}` };
    this.testimonios.update((lista) => lista.filter((t) => t.id !== id));
    return { exito: true, mensaje: 'Opinión eliminada.' };
  }

  async guardarPregunta(entrada: PreguntaFrecuente): Promise<ResultadoOperacion<PreguntaFrecuente>> {
    if (!this.supabase.habilitado || !this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora para editar preguntas.' };
    if (!entrada.pregunta.trim() || !entrada.respuesta.trim()) return { exito: false, mensaje: 'Completa la pregunta y su respuesta.' };
    const fila = { categoria: entrada.categoria.trim(), pregunta: entrada.pregunta.trim(), respuesta: entrada.respuesta.trim(), esta_publicado: entrada.publicada ?? true };
    const consulta = entrada.id
      ? await this.supabase.client.from('preguntas_frecuentes').update(fila).eq('id', entrada.id).select().single()
      : await this.supabase.client.from('preguntas_frecuentes').insert({ ...fila, orden: this.preguntas().length }).select().single();
    if (consulta.error || !consulta.data) return { exito: false, mensaje: `No se pudo guardar la pregunta: ${consulta.error?.message ?? 'sin respuesta de Supabase'}` };
    const d = consulta.data as DbPreguntaFrecuente;
    const guardada: PreguntaFrecuente = { id: d.id, categoria: d.categoria ?? 'General', pregunta: d.pregunta, respuesta: d.respuesta, publicada: d.esta_publicado };
    this.preguntas.update((lista) => entrada.id ? lista.map((p) => p.id === entrada.id ? guardada : p) : [...lista, guardada]);
    return { exito: true, mensaje: 'Pregunta guardada en Supabase.', datos: guardada };
  }

  async eliminarPregunta(id: string): Promise<ResultadoOperacion> {
    if (!this.supabase.habilitado || !this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora para eliminar preguntas.' };
    const { error } = await this.supabase.client.from('preguntas_frecuentes').delete().eq('id', id);
    if (error) return { exito: false, mensaje: `No se pudo eliminar la pregunta: ${error.message}` };
    this.preguntas.update((lista) => lista.filter((p) => p.id !== id));
    return { exito: true, mensaje: 'Pregunta eliminada.' };
  }

  async guardarImagenGaleria(entrada: ImagenGaleria): Promise<ResultadoOperacion<ImagenGaleria>> {
    if (!this.supabase.habilitado || !this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora para editar la galería.' };
    if (!entrada.titulo.trim() || !entrada.imagenUrl.trim()) return { exito: false, mensaje: 'Agrega un título y sube una imagen desde tu dispositivo.' };
    if (!entrada.imagenUrl.startsWith('galeria/')) return { exito: false, mensaje: 'Selecciona una foto de este dispositivo para subirla a Supabase Storage.' };
    const { data: especialidad } = await this.supabase.client.from('especialidades').select('id').eq('slug', entrada.categoria).maybeSingle();
    const fila = { titulo: entrada.titulo.trim(), ruta_archivo: entrada.imagenUrl.trim(), texto_alternativo: entrada.titulo.trim(), esta_publicado: entrada.publicada ?? entrada.autorizada, muestra_clienta: false, especialidad_id: especialidad?.id ?? null, orden: this.galeria().length };
    const consulta = entrada.id
      ? await this.supabase.client.from('imagenes_galeria').update(fila).eq('id', entrada.id).select().single()
      : await this.supabase.client.from('imagenes_galeria').insert(fila).select().single();
    if (consulta.error || !consulta.data) return { exito: false, mensaje: `No se pudo guardar la imagen: ${consulta.error?.message ?? 'sin respuesta de Supabase'}` };
    const d = consulta.data as DbImagenGaleria;
    const guardada: ImagenGaleria = { id: d.id, titulo: d.titulo ?? 'Trabajo', categoria: entrada.categoria, imagenUrl: d.ruta_archivo, autorizada: d.esta_publicado, publicada: d.esta_publicado };
    this.galeria.update((lista) => entrada.id ? lista.map((g) => g.id === entrada.id ? guardada : g) : [...lista, guardada]);
    return { exito: true, mensaje: 'Imagen guardada en Supabase.', datos: guardada };
  }

  async eliminarImagenGaleria(id: string): Promise<ResultadoOperacion> {
    if (!this.supabase.habilitado || !this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora para eliminar imágenes.' };
    const actual = this.galeria().find((imagen) => imagen.id === id);
    const { error } = await this.supabase.client.from('imagenes_galeria').delete().eq('id', id);
    if (error) return { exito: false, mensaje: `No se pudo eliminar la imagen: ${error.message}` };
    if (actual) await this.eliminarImagenAdmin(actual.imagenUrl);
    this.galeria.update((lista) => lista.filter((g) => g.id !== id));
    return { exito: true, mensaje: 'Imagen eliminada.' };
  }

  async guardarDireccion(direccion: string): Promise<ResultadoOperacion> {
    if (!this.supabase.habilitado || !this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora para cambiar la dirección.' };
    const valor = { ...this.configuracion(), direccion: direccion.trim() };
    const { error } = await this.supabase.client.from('contenido_sitio').upsert({ clave: 'configuracion_sitio', valor }, { onConflict: 'clave' });
    if (error) return { exito: false, mensaje: `No se pudo guardar la dirección: ${error.message}` };
    this.configuracion.set(valor);
    return { exito: true, mensaje: 'Dirección guardada en Supabase.' };
  }

  /* ------------------------------------------------------------------ */
  /* Reservas                                                            */
  /* ------------------------------------------------------------------ */

  reservasDeClienta(idClienta: string): Reserva[] {
    return this.reservas()
      .filter((r) => r.idClienta === idClienta)
      .sort((a, b) => b.comienzaEn.localeCompare(a.comienzaEn));
  }

  async cargarMisReservas(): Promise<void> {
    if (!this.supabase.habilitado) return;
    const { data: sesion } = await this.supabase.client.auth.getSession();
    if (!sesion.session?.user) return;
    const { data, error } = await this.supabase.client
      .from('reservas')
      .select('*')
      .order('comienza_en', { ascending: false });
    if (error || !Array.isArray(data)) return;
    const mias: Reserva[] = data.map((r: Record<string, unknown>) => ({
      id: String(r['id']),
      idClienta: String(r['clienta_id']),
      idServicio: String(r['servicio_id']),
      duracionMinutosCopia: Number(r['duracion_minutos_copia'] ?? 60),
      estado: (r['estado'] as Reserva['estado']) ?? 'requested',
      comienzaEn: String(r['comienza_en']),
      terminaEn: String(r['termina_en']),
      precioListaCopia: Number(r['precio_lista_copia'] ?? 0),
      precioAcordadoClp: Number(r['precio_acordado_clp'] ?? 0),
      abonoRequeridoClp: Number(r['abono_requerido_clp'] ?? 10000),
      notasClienta: r['notas_clienta'] ? String(r['notas_clienta']) : undefined,
      creadoEn: String(r['creado_en'] ?? new Date().toISOString()),
    }));
    // Merge: keep admin-loaded/other records, replace this client's records.
    const ids = new Set(mias.map((r) => r.id));
    const idClienta = mias[0]?.idClienta;
    this.reservas.update((lista) => {
      const resto = lista.filter((r) => !(ids.has(r.id) || (idClienta && r.idClienta === idClienta)));
      return [...mias, ...resto].sort((a, b) => b.comienzaEn.localeCompare(a.comienzaEn));
    });
  }

  /** Consulta el estado de una reserva sin cuenta, validando el teléfono en servidor. */
  async consultarEstadoReservaPublica(
    idReserva: string,
    telefono: string
  ): Promise<ResultadoOperacion<{ estado: string }>> {
    if (!this.supabase.habilitado) {
      return { exito: false, mensaje: 'No es posible consultar el estado en este momento.' };
    }
    const { data, error } = await this.supabase.client.rpc('consultar_reserva_publica', {
      p_id: idReserva,
      p_telefono: telefono,
    });
    if (error) {
      return { exito: false, mensaje: 'No pudimos consultar el estado. Intenta de nuevo o escríbenos por WhatsApp.' };
    }
    const fila = Array.isArray(data) ? data[0] : null;
    if (!fila) {
      return { exito: false, mensaje: 'No encontramos esa reserva con ese teléfono.' };
    }
    return { exito: true, mensaje: '', datos: { estado: String(fila.estado_actual) } };
  }

  async crearReserva(entrada: {
    idClienta: string;
    idServicio: string;
    comienzaEn: string;
    notasClienta?: string;
  }): Promise<ResultadoOperacion<Reserva>> {
    const clienta = this.clientas().find((c) => c.id === entrada.idClienta);
    const servicio = this.servicios().find((s) => s.id === entrada.idServicio);
    if (!clienta || !servicio) {
      return { exito: false, mensaje: 'Clienta o servicio no válido.' };
    }

    const duracion = this.duracionServicio(servicio);
    const comienza = new Date(entrada.comienzaEn);
    if (Number.isNaN(comienza.getTime()) || comienza.getTime() < Date.now()) {
      return { exito: false, mensaje: 'Selecciona una fecha y hora futuras.' };
    }

    const terminaEn = sumarMinutos(comienza.toISOString(), duracion);
    if (!this.hayDisponibilidad(comienza.toISOString(), terminaEn)) {
      return {
        exito: false,
        mensaje:
          'Ese horario no está disponible. Revisa los días de atención, los bloqueos o elige otra hora.',
      };
    }

    const precio = this.precioServicio(servicio);
    const ahora = new Date();

    // Con Supabase activo: guardar primero en la BD (fuente oficial). Nada de "enviado" falso.
    if (this.supabase.habilitado) {
      const { data: sesion } = await this.supabase.client.auth.getSession();
      const rpc = sesion.session?.user ? 'solicitar_reserva_clienta' : 'solicitar_reserva_rapida';
      const params = sesion.session?.user
        ? {
            p_servicio_id: servicio.id,
            p_comienza_en: comienza.toISOString(),
            p_notas_clienta: entrada.notasClienta?.trim() || null,
          }
        : {
            p_nombre: clienta.nombreCompleto,
            p_telefono: clienta.telefono,
            p_correo: clienta.correo ?? null,
            p_servicio_id: servicio.id,
            p_comienza_en: comienza.toISOString(),
            p_notas_clienta: entrada.notasClienta?.trim() || null,
          };

      const { data: idNuevo, error } = await this.supabase.client.rpc(rpc, params);
      if (error) {
        await this.cargarAgenda();
        const mensaje =
          error.code === '23P01'
            ? 'Esa hora acaba de ser tomada. Elige otra.'
            : error.code === '22023'
              ? error.message
              : 'No pudimos guardar tu solicitud. Intenta de nuevo o escríbenos por WhatsApp.';
        return { exito: false, mensaje };
      }

      const reserva: Reserva = {
        id: String(idNuevo ?? `res-${Date.now()}`),
        idClienta: clienta.id,
        idServicio: servicio.id,
        duracionMinutosCopia: duracion,
        estado: 'requested',
        comienzaEn: comienza.toISOString(),
        terminaEn,
        precioListaCopia: precio,
        precioAcordadoClp: precio,
        abonoRequeridoClp: this.configuracionApp().abonoRequeridoClp,
        notasClienta: entrada.notasClienta?.trim() || undefined,
        creadoEn: ahora.toISOString(),
      };

      await this.cargarAgenda();
      await this.cargarAdminDesdeSupabase();

      // El correo se envía SOLO después de que Supabase confirmó la reserva.
      void this.notificacion.avisarNuevaReserva({
        nombreClienta: clienta.nombreCompleto,
        telefonoClienta: clienta.telefono,
        servicio: servicio.nombre,
        fechaHora: comienza.toLocaleString('es-CL'),
        notas: reserva.notasClienta,
      });

      return {
        exito: true,
        mensaje: 'Solicitud enviada. El equipo revisará la disponibilidad y te confirmará la reserva.',
        datos: reserva,
      };
    }

    // Modo demo/local (sin Supabase): conserva comportamiento local.
    const reserva: Reserva = {
      id: `res-${Date.now()}`,
      idClienta: clienta.id,
      idServicio: servicio.id,
      duracionMinutosCopia: duracion,
      estado: 'requested',
      comienzaEn: comienza.toISOString(),
      terminaEn,
      precioListaCopia: precio,
      precioAcordadoClp: precio,
      abonoRequeridoClp: this.configuracionApp().abonoRequeridoClp,
      notasClienta: entrada.notasClienta?.trim() || undefined,
      creadoEn: ahora.toISOString(),
    };

    this.reservas.update((lista) => [reserva, ...lista]);
    this.guardarEstado();

    void this.notificacion.avisarNuevaReserva({
      nombreClienta: clienta.nombreCompleto,
      telefonoClienta: clienta.telefono,
      servicio: servicio.nombre,
      fechaHora: comienza.toLocaleString('es-CL'),
      notas: reserva.notasClienta,
    });

    return {
      exito: true,
      mensaje: 'Solicitud enviada. El equipo revisará la disponibilidad y te confirmará la reserva.',
      datos: reserva,
    };
  }

  private async cambiarEstadoReservaAdmin(
    idReserva: string,
    estado: 'confirmed' | 'cancelled' | 'finished' | 'no_show',
    exitoMsg: string,
    motivo?: string
  ): Promise<ResultadoOperacion> {
    if (!this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora.' };
    if (!this.supabase.habilitado) {
      // Modo local/demo.
      const ahora = new Date().toISOString();
      this.reservas.update((lista) =>
        lista.map((r) => {
          if (r.id !== idReserva) return r;
          if (estado === 'confirmed') return { ...r, estado, confirmadoEn: ahora };
          if (estado === 'cancelled') return { ...r, estado, canceladoEn: ahora, motivoCancelacion: motivo?.trim() || 'Sin motivo indicado.' };
          return { ...r, estado };
        })
      );
      this.guardarEstado();
      return { exito: true, mensaje: exitoMsg };
    }
    const { error } = await this.supabase.client.rpc('cambiar_estado_reserva_admin', {
      p_id: idReserva,
      p_estado: estado,
      p_motivo: motivo?.trim() || null,
    });
    if (error) return { exito: false, mensaje: error.message || 'No se pudo actualizar la reserva.' };
    await Promise.all([this.cargarAdminDesdeSupabase(), this.cargarAgenda()]);
    return { exito: true, mensaje: exitoMsg };
  }

  async confirmarReserva(idReserva: string): Promise<ResultadoOperacion> {
    return this.cambiarEstadoReservaAdmin(idReserva, 'confirmed', 'Reserva confirmada.');
  }

  async marcarReservaEsperaAbono(idReserva: string): Promise<ResultadoOperacion> {
    if (!this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora.' };
    if (!this.supabase.habilitado) {
      const reserva = this.reservas().find((r) => r.id === idReserva);
      if (!reserva) return { exito: false, mensaje: 'Reserva no encontrada.' };
      if (reserva.estado !== 'requested') {
        return { exito: false, mensaje: 'Solo una reserva solicitada puede pasar a espera de abono.' };
      }
      const vence = sumarDias(new Date(), 2).toISOString();
      this.reservas.update((lista) =>
        lista.map((r) => (r.id === idReserva ? { ...r, estado: 'awaiting_deposit', venceAbonoEn: vence } : r))
      );
      this.registrarLog('Abono solicitado', `Reserva ${idReserva} queda esperando abono.`, 'Administración');
      this.guardarEstado();
      return { exito: true, mensaje: 'Reserva marcada como esperando abono.' };
    }
    const { error } = await this.supabase.client.rpc('cambiar_estado_reserva_admin', {
      p_id: idReserva,
      p_estado: 'awaiting_deposit',
      p_motivo: null,
    });
    if (error) return { exito: false, mensaje: error.message || 'No se pudo actualizar la reserva.' };
    await Promise.all([this.cargarAdminDesdeSupabase(), this.cargarAgenda()]);
    return { exito: true, mensaje: 'Reserva marcada como esperando abono. Contáctala para indicarle el abono.' };
  }

  async cancelarReserva(
    idReserva: string,
    motivo: string,
    porAdmin = false
  ): Promise<ResultadoOperacion> {
    // Admin: usa RPC de admin. Clienta (Mi cuenta): usa cancelar_mi_reserva.
    if (porAdmin) {
      return this.cambiarEstadoReservaAdmin(idReserva, 'cancelled', 'Reserva cancelada.', motivo);
    }

    if (!this.supabase.habilitado) {
      const ahora = new Date().toISOString();
      this.reservas.update((lista) =>
        lista.map((r) =>
          r.id === idReserva
            ? { ...r, estado: 'cancelled', canceladoEn: ahora, motivoCancelacion: motivo.trim() || 'Sin motivo indicado.' }
            : r
        )
      );
      this.guardarEstado();
      return { exito: true, mensaje: 'Reserva cancelada.' };
    }

    const { data: sesion } = await this.supabase.client.auth.getSession();
    if (sesion.session?.user) {
      const { error } = await this.supabase.client.rpc('cancelar_mi_reserva', {
        p_id: idReserva,
        p_motivo: motivo?.trim() || null,
      });
      if (error) return { exito: false, mensaje: error.message || 'No se pudo cancelar la reserva.' };
      await Promise.all([this.cargarAdminDesdeSupabase(), this.cargarAgenda()]);
      return { exito: true, mensaje: 'Reserva cancelada.' };
    }

    // Sin sesión (reserva rápida): no hay permiso de UPDATE por RLS; se informa claramente.
    return {
      exito: false,
      mensaje: 'Para cancelar esta reserva, escríbenos por WhatsApp y la anulamos por ti.',
    };
  }

  async finalizarReserva(idReserva: string): Promise<ResultadoOperacion> {
    return this.cambiarEstadoReservaAdmin(idReserva, 'finished', 'Atención marcada como realizada.');
  }

  async marcarReservaNoShow(idReserva: string): Promise<ResultadoOperacion> {
    return this.cambiarEstadoReservaAdmin(idReserva, 'no_show', 'Reserva marcada como no asistió.');
  }

  hayDisponibilidad(comienzaEn: string, terminaEn: string): boolean {
    const inicio = new Date(comienzaEn);
    const fin = new Date(terminaEn);
    if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) return false;

    // Día y hora en zona horaria de Chile (evita diferencias en celulares con otra zona).
    const partes = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Santiago',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(inicio);
    const mapaDia: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const diaSemana = mapaDia[partes.find((p) => p.type === 'weekday')?.value ?? 'Sun'] ?? 0;
    const hora = Number(partes.find((p) => p.type === 'hour')?.value ?? '0');
    const minuto = Number(partes.find((p) => p.type === 'minute')?.value ?? '0');

    const horario = this.horarios().find((h) => h.diaSemana === diaSemana);
    if (!horario || !horario.estaAbierto || !horario.abreALas || !horario.cierraALas) {
      return false;
    }

    const minutosInicio = hora * 60 + minuto;
    const duracionMin = Math.max(0, Math.round((fin.getTime() - inicio.getTime()) / 60000));
    const minutosFin = minutosInicio + duracionMin;
    const [abreH, abreM] = horario.abreALas.split(':').map(Number);
    const [cierraH, cierraM] = horario.cierraALas.split(':').map(Number);
    const abre = abreH * 60 + abreM;
    const cierra = cierraH * 60 + cierraM;
    if (minutosInicio < abre || minutosFin > cierra) return false;

    // Con Supabase activo la disponibilidad real viene de rangos ocupados (reservas+bloqueos) en BD.
    if (this.supabase.habilitado) {
      return !this.rangosOcupados().some((r) => {
        const rIni = new Date(r.comienzaEn).getTime();
        const rFin = new Date(r.terminaEn).getTime();
        return rIni < fin.getTime() && rFin > inicio.getTime();
      });
    }

    const bloqueada = this.fechasBloqueadas().some(
      (b) =>
        new Date(b.comienzaEn).getTime() < fin.getTime() &&
        new Date(b.terminaEn).getTime() > inicio.getTime()
    );
    if (bloqueada) return false;

    const ocupada = this.reservas().some(
      (r) =>
        ['requested', 'awaiting_deposit', 'confirmed'].includes(r.estado) &&
        new Date(r.comienzaEn).getTime() < fin.getTime() &&
        new Date(r.terminaEn).getTime() > inicio.getTime()
    );
    return !ocupada;
  }

  /** Carga rangos ocupados (solo horas, sin datos personales) desde Supabase. */
  async cargarAgenda(): Promise<void> {
    if (!this.supabase.habilitado) return;
    const desde = new Date();
    const hasta = new Date(Date.now() + 120 * 24 * 60 * 60 * 1000);
    const { data, error } = await this.supabase.client.rpc('horas_ocupadas', {
      p_desde: desde.toISOString(),
      p_hasta: hasta.toISOString(),
    });
    if (error) {
      // Mantiene el último dato conocido; la RPC de reserva valida igual en servidor.
      console.warn('No se pudo cargar la agenda:', error.message);
      return;
    }
    this.rangosOcupados.set(
      (data ?? []).map((r: { comienza_en: string; termina_en: string }) => ({
        comienzaEn: String(r.comienza_en),
        terminaEn: String(r.termina_en),
      }))
    );
  }

  alternarDiaAtencion(diaSemana: number): void {
    const actual = this.horarios().find((h) => h.diaSemana === diaSemana);
    if (actual) void this.guardarHorario({ ...actual, estaAbierto: !actual.estaAbierto });
  }

  async guardarHorario(horario: HorarioAtencion): Promise<ResultadoOperacion> {
    if (!this.supabase.habilitado || !this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora para cambiar horarios.' };
    if (horario.estaAbierto && horario.abreALas && horario.cierraALas && horario.cierraALas <= horario.abreALas) return { exito: false, mensaje: 'La hora de cierre debe ser posterior a la de apertura.' };
    const { data, error } = await this.supabase.client.from('horarios_atencion').update({
      abre_a_las: horario.abreALas ?? null, cierra_a_las: horario.cierraALas ?? null,
      esta_abierto: horario.estaAbierto,
    }).eq('dia_semana', horario.diaSemana).select('id').maybeSingle();
    if (error || !data) return { exito: false, mensaje: `No se pudo guardar el horario: ${error?.message ?? 'día no encontrado'}` };
    this.horarios.update((lista) => lista.map((h) => h.diaSemana === horario.diaSemana ? horario : h));
    return { exito: true, mensaje: 'Horario guardado en Supabase.' };
  }


  pagosDeReserva(idReserva: string): Pago[] {
    return this.pagos().filter((p) => p.idReserva === idReserva);
  }

  pagosDeClienta(idClienta: string): Pago[] {
    return this.pagos().filter((p) => p.idClienta === idClienta);
  }

  pagosValidadosDeClienta(idClienta: string): Pago[] {
    return this.pagosDeClienta(idClienta).filter((p) => p.estado === 'validated' && !p.idAtencion);
  }

  totalValidadoReserva(idReserva: string): number {
    return this.pagosDeReserva(idReserva)
      .filter((p) => p.estado === 'validated')
      .reduce((total, p) => total + p.montoClp, 0);
  }

  excedenteReserva(idReserva: string): number {
    const reserva = this.reservas().find((r) => r.id === idReserva);
    if (!reserva) return 0;
    return Math.max(0, this.totalValidadoReserva(idReserva) - reserva.precioAcordadoClp);
  }
  registrarPago(entrada: {
    idClienta: string;
    montoClp: number;
    metodo: MetodoPago;
    idReserva?: string;
    referenciaTransferencia?: string;
    rutaComprobante?: string;
    nota?: string;
    pagadoEn?: string;
  }): ResultadoOperacion<Pago> {
    const clienta = this.clientas().find((c) => c.id === entrada.idClienta);
    if (!clienta) return { exito: false, mensaje: 'Clienta no válida.' };
    if (!Number.isFinite(entrada.montoClp) || entrada.montoClp <= 0) {
      return { exito: false, mensaje: 'El monto debe ser mayor que cero.' };
    }

    const ahora = new Date().toISOString();
    const pago: Pago = {
      id: `pay-${Date.now()}`,
      idClienta: clienta.id,
      idReserva: entrada.idReserva,
      montoClp: Math.round(entrada.montoClp),
      metodo: entrada.metodo,
      referenciaTransferencia: entrada.referenciaTransferencia?.trim() || undefined,
      rutaComprobante: entrada.rutaComprobante?.trim() || undefined,
      estado: 'pending_review',
      pagadoEn: entrada.pagadoEn ?? ahora,
      notaRevision: entrada.nota?.trim() || undefined,
      creadoEn: ahora,
    };

    this.pagos.update((lista) => [pago, ...lista]);
    this.registrarLog(
      'Pago registrado',
      `${clienta.nombreCompleto} registró ${pago.montoClp} CLP (${pago.metodo}). Queda pendiente de revisión.`,
      clienta.nombreCompleto
    );
    this.guardarEstado();
    return {
      exito: true,
      mensaje: 'Pago registrado. El equipo debe revisarlo y validarlo.',
      datos: pago,
    };
  }

  validarPago(idPago: string): ResultadoOperacion {
    const pago = this.pagos().find((p) => p.id === idPago);
    if (!pago) return { exito: false, mensaje: 'Pago no encontrado.' };
    if (pago.estado !== 'pending_review') {
      return { exito: false, mensaje: 'Solo un pago pendiente de revisión puede validarse.' };
    }
    const ahora = new Date().toISOString();
    this.pagos.update((lista) =>
      lista.map((p) =>
        p.id === idPago
          ? {
              ...p,
              estado: 'validated',
              montoAplicadoClp: p.montoClp,
              revisadoEn: ahora,
            }
          : p
      )
    );
    this.registrarLog('Pago validado', `Pago ${idPago} validado por el equipo.`, 'Administración');
    this.guardarEstado();
    return { exito: true, mensaje: 'Pago validado.' };
  }

  rechazarPago(idPago: string, nota: string): ResultadoOperacion {
    const pago = this.pagos().find((p) => p.id === idPago);
    if (!pago) return { exito: false, mensaje: 'Pago no encontrado.' };
    if (pago.estado !== 'pending_review') {
      return { exito: false, mensaje: 'Solo un pago pendiente de revisión puede rechazarse.' };
    }
    this.pagos.update((lista) =>
      lista.map((p) =>
        p.id === idPago
          ? {
              ...p,
              estado: 'rejected',
              revisadoEn: new Date().toISOString(),
              notaRevision: nota.trim() || 'Rechazado por el equipo.',
            }
          : p
      )
    );
    this.registrarLog('Pago rechazado', `Pago ${idPago} rechazado. ${nota}`, 'Administración');
    this.guardarEstado();
    return { exito: true, mensaje: 'Pago rechazado.' };
  }

  marcarPagoDuplicado(idPago: string, idOriginal?: string): ResultadoOperacion {
    const pago = this.pagos().find((p) => p.id === idPago);
    if (!pago) return { exito: false, mensaje: 'Pago no encontrado.' };
    if (pago.estado !== 'pending_review') {
      return { exito: false, mensaje: 'Solo un pago pendiente de revisión puede marcarse como duplicado.' };
    }
    this.pagos.update((lista) =>
      lista.map((p) =>
        p.id === idPago
          ? {
              ...p,
              estado: 'duplicate',
              pagoDuplicadoDeId: idOriginal,
              revisadoEn: new Date().toISOString(),
            }
          : p
      )
    );
    this.registrarLog('Pago duplicado', `Pago ${idPago} marcado como duplicado.`, 'Administración');
    this.guardarEstado();
    return { exito: true, mensaje: 'Pago marcado como duplicado.' };
  }

  movimientosDeClienta(idClienta: string): MovimientoSaldo[] {
    return this.movimientos()
      .filter((m) => m.idClienta === idClienta)
      .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
  }

  resumenSaldo(idClienta: string): ResumenSaldo {
    const movimientos = this.movimientosDeClienta(idClienta);
    const totalCreditos = movimientos
      .filter((m) => m.tipoMovimiento === 'credit_in')
      .reduce((total, m) => total + m.montoClp, 0);
    const totalAplicado = movimientos
      .filter((m) => m.tipoMovimiento === 'credit_applied')
      .reduce((total, m) => total + m.montoClp, 0);
    const totalDevuelto = movimientos
      .filter((m) => m.tipoMovimiento === 'refund_paid')
      .reduce((total, m) => total + m.montoClp, 0);
    const devolucionesPendientes = movimientos
      .filter((m) => m.tipoMovimiento === 'refund_requested')
      .reduce((total, m) => total + m.montoClp, 0);
    return {
      aFavor: Math.max(0, totalCreditos - totalAplicado - totalDevuelto),
      devolucionesPendientes,
      totalCreditos,
      totalAplicado,
    };
  }

  saldoClienta(idClienta: string): number {
    return this.resumenSaldo(idClienta).aFavor;
  }

  resolverExcedente(idPago: string, opcion: 'credit' | 'refund'): ResultadoOperacion<MovimientoSaldo> {
    const pago = this.pagos().find((p) => p.id === idPago);
    if (!pago) return { exito: false, mensaje: 'Pago no encontrado.' };
    if (pago.estado !== 'validated') {
      return { exito: false, mensaje: 'El pago debe estar validado para resolver un excedente.' };
    }
    if (!pago.idReserva) {
      return { exito: false, mensaje: 'El pago no está asociado a una reserva.' };
    }
    const yaResuelto = this.movimientos().some((m) => {
      if (m.tipoMovimiento !== 'credit_in' && m.tipoMovimiento !== 'refund_requested') {
        return false;
      }
      if (!m.idPago) return false;
      const pagoMovimiento = this.pagos().find((p) => p.id === m.idPago);
      return pagoMovimiento?.idReserva === pago.idReserva;
    });
    if (yaResuelto) {
      return { exito: false, mensaje: 'El excedente de este pago ya fue resuelto.' };
    }
    const excedente = this.excedenteReserva(pago.idReserva);
    if (excedente <= 0) {
      return { exito: false, mensaje: 'Este pago no presenta excedente.' };
    }

    const tipo: EstadoMovimientoSaldo = opcion === 'credit' ? 'credit_in' : 'refund_requested';
    const movimiento: MovimientoSaldo = {
      id: `mov-${Date.now()}`,
      idClienta: pago.idClienta,
      tipoMovimiento: tipo,
      montoClp: excedente,
      idPago: pago.id,
      nota:
        opcion === 'credit'
          ? 'Excedente del pago elegido como saldo a favor.'
          : 'Excedente del pago: devolución solicitada por la clienta.',
      creadoEn: new Date().toISOString(),
    };
    this.movimientos.update((lista) => [movimiento, ...lista]);
    this.registrarLog(
      opcion === 'credit' ? 'Saldo a favor registrado' : 'Devolución solicitada',
      `${pago.idClienta} · ${excedente} CLP asociado al pago ${pago.id}.`,
      'Administración'
    );
    this.guardarEstado();
    return {
      exito: true,
      mensaje:
        opcion === 'credit'
          ? 'Excedente registrado como saldo a favor.'
          : 'Devolución registrada como pendiente.',
      datos: movimiento,
    };
  }

  aplicarSaldo(idClienta: string, montoClp: number, nota: string): ResultadoOperacion<MovimientoSaldo> {
    const saldo = this.saldoClienta(idClienta);
    if (!Number.isFinite(montoClp) || montoClp <= 0) {
      return { exito: false, mensaje: 'El monto a aplicar debe ser mayor que cero.' };
    }
    if (montoClp > saldo) {
      return { exito: false, mensaje: `El saldo disponible es ${saldo} CLP.` };
    }
    const movimiento: MovimientoSaldo = {
      id: `mov-${Date.now()}`,
      idClienta,
      tipoMovimiento: 'credit_applied',
      montoClp: Math.round(montoClp),
      nota: nota.trim() || 'Saldo aplicado a una reserva o atención.',
      creadoEn: new Date().toISOString(),
    };
    this.movimientos.update((lista) => [movimiento, ...lista]);
    this.registrarLog('Saldo aplicado', `${montoClp} CLP aplicados a ${idClienta}.`, 'Administración');
    this.guardarEstado();
    return { exito: true, mensaje: 'Saldo aplicado.', datos: movimiento };
  }

  registrarDevolucionPagada(idMovimiento: string): ResultadoOperacion {
    const movimiento = this.movimientos().find((m) => m.id === idMovimiento);
    if (!movimiento || movimiento.tipoMovimiento !== 'refund_requested') {
      return { exito: false, mensaje: 'Devolución pendiente no encontrada.' };
    }
    this.movimientos.update((lista) =>
      lista.map((m) =>
        m.id === idMovimiento
          ? {
              ...m,
              tipoMovimiento: 'refund_paid',
              idMovimientoRelacionado: m.id,
            }
          : m
      )
    );
    this.registrarLog('Devolución pagada', `Devolución ${idMovimiento} marcada como pagada.`, 'Administración');
    this.guardarEstado();
    return { exito: true, mensaje: 'Devolución marcada como pagada.' };
  }

  /* ------------------------------------------------------------------ */
  async bloquearFecha(entrada: {
    comienzaEn: string;
    terminaEn: string;
    motivo?: string;
  }): Promise<ResultadoOperacion<FechaBloqueada>> {
    if (!entrada.comienzaEn || !entrada.terminaEn) {
      return { exito: false, mensaje: 'Indica el inicio y el término del bloqueo.' };
    }
    if (new Date(entrada.comienzaEn) >= new Date(entrada.terminaEn)) {
      return { exito: false, mensaje: 'El inicio del bloqueo debe ser anterior al término.' };
    }

    if (this.supabase.habilitado) {
      if (!this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora.' };
      const { data, error } = await this.supabase.client.rpc('guardar_bloqueo_admin', {
        p_comienza_en: new Date(entrada.comienzaEn).toISOString(),
        p_termina_en: new Date(entrada.terminaEn).toISOString(),
        p_motivo: entrada.motivo?.trim() || null,
      });
      if (error) return { exito: false, mensaje: error.message || 'No se pudo guardar el bloqueo.' };
      await Promise.all([this.cargarAdminDesdeSupabase(), this.cargarAgenda()]);
      const bloqueo: FechaBloqueada = {
        id: String(data ?? `bloq-${Date.now()}`),
        comienzaEn: entrada.comienzaEn,
        terminaEn: entrada.terminaEn,
        motivo: entrada.motivo?.trim() || undefined,
        creadoEn: new Date().toISOString(),
      };
      return { exito: true, mensaje: 'Fecha bloqueada.', datos: bloqueo };
    }

    const bloqueo: FechaBloqueada = {
      id: `bloq-${Date.now()}`,
      comienzaEn: entrada.comienzaEn,
      terminaEn: entrada.terminaEn,
      motivo: entrada.motivo?.trim() || undefined,
      creadoEn: new Date().toISOString(),
    };
    this.fechasBloqueadas.update((lista) => [bloqueo, ...lista]);
    this.registrarLog('Fecha bloqueada', bloqueo.motivo ?? 'Bloqueo de agenda.', 'Administración');
    this.guardarEstado();
    return { exito: true, mensaje: 'Fecha bloqueada.', datos: bloqueo };
  }

  async eliminarFechaBloqueada(id: string): Promise<ResultadoOperacion> {
    if (this.supabase.habilitado) {
      if (!this.adminAutenticado()) return { exito: false, mensaje: 'Inicia sesión como administradora.' };
      const { error } = await this.supabase.client.rpc('eliminar_bloqueo_admin', { p_id: id });
      if (error) return { exito: false, mensaje: error.message || 'No se pudo eliminar el bloqueo.' };
      await Promise.all([this.cargarAdminDesdeSupabase(), this.cargarAgenda()]);
      return { exito: true, mensaje: 'Bloqueo eliminado.' };
    }
    this.fechasBloqueadas.update((lista) => lista.filter((b) => b.id !== id));
    this.guardarEstado();
    return { exito: true, mensaje: 'Bloqueo eliminado.' };
  }

  /* ------------------------------------------------------------------ */
  /* Regalos de recompensas                                              */
  /* ------------------------------------------------------------------ */

  regalosDeClienta(idClienta: string): RegaloRecompensa[] {
    return this.regalos()
      .filter((r) => r.idClientaRegaladora === idClienta)
      .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
  }

  crearRegalo(
    idTarjeta: string,
    destinataria: string,
    notaAutorizacion?: string
  ): ResultadoOperacion<RegaloRecompensa> {
    const tarjeta = this.tarjetas().find((t) => t.id === idTarjeta);
    if (!tarjeta) return { exito: false, mensaje: 'Tarjeta no encontrada.' };
    if (tarjeta.estado !== 'reward_pending') {
      return { exito: false, mensaje: 'Solo una recompensa pendiente puede regalarse.' };
    }
    const clienta = this.clientas().find((c) => c.id === tarjeta.idClienta);
    if (!clienta) return { exito: false, mensaje: 'Clienta no encontrada.' };

    const ahora = new Date();
    const codigo = `AS-REG-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const regalo: RegaloRecompensa = {
      id: `reg-${Date.now()}`,
      idCiclo: tarjeta.id,
      idClientaRegaladora: clienta.id,
      codigo,
      estado: 'gift_pending',
      venceEn: sumarDias(ahora, this.configuracionApp().diasVigenciaRecompensa).toISOString(),
      nombreDestinataria: destinataria.trim() || undefined,
      notaAutorizacion: notaAutorizacion?.trim() || undefined,
      creadoEn: ahora.toISOString(),
    };

    this.regalos.update((lista) => [regalo, ...lista]);
    this.tarjetas.update((lista) =>
      lista.map((t) =>
        t.id === idTarjeta
          ? { ...t, estado: 'closed', fechaCanje: ahora.toISOString(), motivoCierre: 'gifted' }
          : t
      )
    );
    this.crearNuevoCicloTarjeta(clienta, tarjeta.idEspecialidad);
    this.registrarLog(
      'Recompensa regalada',
      `${clienta.nombreCompleto} regaló ${tarjeta.codigoTarjeta} (${tarjeta.tituloRecompensa}) a ${destinataria || 'una persona autorizada'}. Código ${codigo}.`,
      'Administración'
    );
    this.guardarEstado();
    return {
      exito: true,
      mensaje: `Regalo registrado con código ${codigo}.`,
      datos: regalo,
    };
  }

  canjearRegalo(idRegalo: string, nombrePersona?: string): ResultadoOperacion {
    const regalo = this.regalos().find((r) => r.id === idRegalo);
    if (!regalo) return { exito: false, mensaje: 'Regalo no encontrado.' };
    if (regalo.estado !== 'gift_pending') {
      return { exito: false, mensaje: 'Este regalo ya no está disponible para canje.' };
    }
    if (new Date(regalo.venceEn) < new Date()) {
      this.regalos.update((lista) =>
        lista.map((r) => (r.id === idRegalo ? { ...r, estado: 'expired' } : r))
      );
      this.guardarEstado();
      return { exito: false, mensaje: 'El regalo está expirado.' };
    }
    const ahora = new Date().toISOString();
    this.regalos.update((lista) =>
      lista.map((r) =>
        r.id === idRegalo
          ? {
              ...r,
              estado: 'redeemed',
              canjeadoEn: ahora,
              nombrePersonaAutorizada: nombrePersona?.trim() || r.nombrePersonaAutorizada,
            }
          : r
      )
    );
    this.registrarLog(
      'Regalo canjeado',
      `Regalo ${regalo.codigo} canjeado por ${nombrePersona || regalo.nombrePersonaAutorizada || 'persona autorizada'}.`,
      'Administración'
    );
    this.guardarEstado();
    return { exito: true, mensaje: 'Regalo canjeado.' };
  }

  cancelarRegalo(idRegalo: string, motivo: string): ResultadoOperacion {
    const regalo = this.regalos().find((r) => r.id === idRegalo);
    if (!regalo) return { exito: false, mensaje: 'Regalo no encontrado.' };
    if (regalo.estado !== 'gift_pending') {
      return { exito: false, mensaje: 'Solo un regalo pendiente puede cancelarse.' };
    }
    this.regalos.update((lista) =>
      lista.map((r) =>
        r.id === idRegalo
          ? {
              ...r,
              estado: 'cancelled',
              canceladoEn: new Date().toISOString(),
              motivoCancelacion: motivo.trim() || 'Cancelado por el equipo.',
            }
          : r
      )
    );
    this.registrarLog('Regalo cancelado', `Regalo ${regalo.codigo} cancelado. ${motivo}`, 'Administración');
    this.guardarEstado();
    return { exito: true, mensaje: 'Regalo cancelado.' };
  }

  /* ------------------------------------------------------------------ */
  /* Consentimientos                                                     */
  /* ------------------------------------------------------------------ */

  consentimientosDeClienta(idClienta: string): Consentimiento[] {
    return this.consentimientos()
      .filter((c) => c.idClienta === idClienta)
      .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
  }

  consentimientoVigente(
    idClienta: string,
    finalidad: FinalidadConsentimiento
  ): boolean | null {
    const registro = this.consentimientosDeClienta(idClienta).find(
      (c) => c.finalidad === finalidad
    );
    return registro ? registro.otorgado : null;
  }

  registrarConsentimiento(entrada: {
    idClienta: string;
    finalidad: FinalidadConsentimiento;
    otorgado: boolean;
    origen?: string;
  }): ResultadoOperacion<Consentimiento> {
    const clienta = this.clientas().find((c) => c.id === entrada.idClienta);
    if (!clienta) return { exito: false, mensaje: 'Clienta no válida.' };

    const registro: Consentimiento = {
      id: `cons-${Date.now()}`,
      idClienta: clienta.id,
      finalidad: entrada.finalidad,
      otorgado: entrada.otorgado,
      versionTextoLegal: 'v1-2026-12',
      origen: entrada.origen ?? 'mi_cuenta',
      creadoEn: new Date().toISOString(),
    };
    this.consentimientos.update((lista) => [registro, ...lista]);
    this.registrarLog(
      'Consentimiento registrado',
      `${clienta.nombreCompleto} · ${entrada.finalidad}: ${entrada.otorgado ? 'otorgado' : 'retirado'}.`,
      clienta.nombreCompleto
    );
    this.guardarEstado();
    return { exito: true, mensaje: 'Consentimiento registrado.', datos: registro };
  }

  /* ------------------------------------------------------------------ */
  /* Configuración                                                       */
  /* ------------------------------------------------------------------ */

  actualizarConfiguracionApp(cambios: Partial<ConfiguracionApp>): void {
    this.configuracionApp.update((actual) => ({ ...actual, ...cambios }));
    this.registrarLog('Configuración actualizada', 'Se actualizaron los parámetros del negocio.', 'Administración');
    this.guardarEstado();
    if (this.supabase.habilitado) {
      void this.supabase.client.rpc('guardar_configuracion_app', {
        p_clave: 'general',
        p_valor: this.configuracionApp(),
      });
    }
  }

  restaurarDatosDemo(): void {
    localStorage.removeItem(CLAVE_ALMACENAMIENTO);
    this.cerrarSesionClienta();
    this.configuracion.set(structuredClone(CONFIGURACION_INICIAL));
    this.configuracionApp.set(structuredClone(CONFIGURACION_APP_INICIAL));
    this.programas.set(structuredClone(PROGRAMAS_INICIALES));
    this.servicios.set(structuredClone(SERVICIOS_INICIALES));
    this.clientas.set(structuredClone(CLIENTAS_INICIALES));
    this.tarjetas.set(structuredClone(TARJETAS_INICIALES));
    this.atenciones.set(structuredClone(ATENCIONES_INICIALES));
    this.promociones.set(structuredClone(PROMOCIONES_INICIALES));
    this.testimonios.set(structuredClone(TESTIMONIOS_INICIALES));
    this.galeria.set(structuredClone(GALERIA_INICIAL));
    this.preguntas.set(structuredClone(PREGUNTAS_INICIALES));
    this.registros.set(structuredClone(HISTORIAL_INICIAL));
    this.reservas.set(structuredClone(RESERVAS_INICIALES));
    this.pagos.set(structuredClone(PAGOS_INICIALES));
    this.movimientos.set(structuredClone(MOVIMIENTOS_SALDO_INICIALES));
    this.regalos.set(structuredClone(REGALOS_INICIALES));
    this.consentimientos.set(structuredClone(CONSENTIMIENTOS_INICIALES));
    this.horarios.set(structuredClone(HORARIOS_INICIALES));
    this.fechasBloqueadas.set(structuredClone(FECHAS_BLOQUEADAS_INICIALES));
    this.idClientaActiva.set(null);
  }

  /* ------------------------------------------------------------------ */
  /* Internos                                                            */
  /* ------------------------------------------------------------------ */

  private crearTarjetaEnMemoria(
    clienta: Clienta,
    programa: ProgramaFidelizacion,
    numeroCiclo: number
  ): TarjetaFidelizacion {
    const sufijo = numeroCiclo > 1 ? `-C${numeroCiclo}` : '';
    return {
      id: `card-${clienta.id}-${programa.idEspecialidad}-${numeroCiclo}-${Date.now()}`,
      idClienta: clienta.id,
      idEspecialidad: programa.idEspecialidad,
      numeroCiclo,
      codigoTarjeta: `${clienta.codigo}-${programa.sufijoCodigo}${sufijo}`,
      estado: 'active',
      visitasRequeridas: programa.visitasRequeridas,
      tituloRecompensa: programa.tituloRecompensa,
      sellos: [],
      fechaCreacion: new Date().toISOString(),
    };
  }

  private crearNuevoCicloTarjeta(
    clienta: Clienta,
    idEspecialidad: IdEspecialidad
  ): TarjetaFidelizacion {
    const programa = this.obtenerProgramaPorEspecialidad(idEspecialidad);
    const cantidadPrevia = this.tarjetas().filter(
      (t) => t.idClienta === clienta.id && t.idEspecialidad === idEspecialidad
    ).length;
    const nuevaTarjeta = this.crearTarjetaEnMemoria(clienta, programa, cantidadPrevia + 1);
    this.tarjetas.update((lista) => [...lista, nuevaTarjeta]);
    this.registrarLog(
      'Nuevo ciclo iniciado',
      `Se creó la tarjeta ${nuevaTarjeta.codigoTarjeta} para ${clienta.nombreCompleto}.`,
      'Sistema'
    );
    return nuevaTarjeta;
  }

  private registrarLog(accion: string, detalle: string, autor: string): void {
    const entrada: RegistroActividad = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      fechaHora: new Date().toISOString(),
      accion,
      detalle,
      autor,
    };
    this.registros.update((lista) => [entrada, ...lista].slice(0, 100));
  }

  private estadoPorDefecto(): EstadoPersistido {
    return {
      configuracion: structuredClone(CONFIGURACION_INICIAL),
      configuracionApp: structuredClone(CONFIGURACION_APP_INICIAL),
      programas: structuredClone(PROGRAMAS_INICIALES),
      servicios: structuredClone(SERVICIOS_INICIALES),
      clientas: structuredClone(CLIENTAS_INICIALES),
      tarjetas: structuredClone(TARJETAS_INICIALES),
      atenciones: structuredClone(ATENCIONES_INICIALES),
      promociones: structuredClone(PROMOCIONES_INICIALES),
      testimonios: structuredClone(TESTIMONIOS_INICIALES),
      galeria: structuredClone(GALERIA_INICIAL),
      preguntas: structuredClone(PREGUNTAS_INICIALES),
      registros: structuredClone(HISTORIAL_INICIAL),
      reservas: structuredClone(RESERVAS_INICIALES),
      pagos: structuredClone(PAGOS_INICIALES),
      movimientos: structuredClone(MOVIMIENTOS_SALDO_INICIALES),
      regalos: structuredClone(REGALOS_INICIALES),
      consentimientos: structuredClone(CONSENTIMIENTOS_INICIALES),
      horarios: structuredClone(HORARIOS_INICIALES),
      fechasBloqueadas: structuredClone(FECHAS_BLOQUEADAS_INICIALES),
    };
  }

  private normalizarConfiguracionApp(
    guardada: ConfiguracionApp | undefined,
    base: ConfiguracionApp,
  ): ConfiguracionApp {
    if (!guardada) return base;

    const migrada: ConfiguracionApp = {
      ...base,
      ...guardada,
      datosTransferencia: {
        ...base.datosTransferencia,
        ...(guardada.datosTransferencia ?? {}),
      },
    };

    const marcaAntigua = (valor: string) => /^ali(\s|beauty)/i.test(valor.trim());
    if (marcaAntigua(migrada.nombreNegocio)) {
      migrada.nombreNegocio = base.nombreNegocio;
    }
    if (migrada.correoContacto === 'contacto@alibeauty.cl') {
      migrada.correoContacto = base.correoContacto;
    }
    if (marcaAntigua(migrada.datosTransferencia.titular)) {
      migrada.datosTransferencia.titular = base.datosTransferencia.titular;
    }

    return migrada;
  }

  /** Reemplaza referencias antiguas a una persona por el equipo del estudio. */
  private limpiarAli<T>(valor: T): T {
    if (typeof valor === 'string') {
      const limpio = valor
        .replace(/\bali-/gi, 'AS-')
        .replace(/Soy Ali,\s*cosmetóloga/gi, 'Detrás de Art de Soi hay una cosmetóloga')
        .replace(/Soy Ali,\s*/gi, '')
        .replace(/Ali \(Admin\)/g, 'Administración')
        .replace(/Club de Clientas Ali/g, 'Club de Clientas Art de Soi')
        .replace(/\bAli\b/g, 'el equipo');
      return limpio as T;
    }
    if (Array.isArray(valor)) {
      return valor.map((item) => this.limpiarAli(item)) as T;
    }
    if (valor && typeof valor === 'object') {
      const copia = { ...(valor as Record<string, unknown>) };
      for (const clave of Object.keys(copia)) {
        copia[clave] = this.limpiarAli(copia[clave]);
      }
      return copia as T;
    }
    return valor;
  }

  private leerSesionClienta(): string | null {
    try {
      const id = localStorage.getItem(CLAVE_SESION_CLIENTA);
      if (!id) return null;
      return this.clientas().some((c) => c.id === id) ? id : null;
    } catch {
      return null;
    }
  }

  private cargarEstado(): EstadoPersistido {
    const base = this.estadoPorDefecto();
    try {
      const guardado = localStorage.getItem(CLAVE_ALMACENAMIENTO);
      if (guardado) {
        const parcial = JSON.parse(guardado) as Partial<EstadoPersistido>;
        const { configuracion: _configuracion, servicios: _servicios, testimonios: _testimonios, galeria: _galeria, preguntas: _preguntas, horarios: _horarios, ...estadoLocal } = parcial;
        localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(estadoLocal));
        return {
          configuracion: base.configuracion,
          configuracionApp: this.normalizarConfiguracionApp(
            parcial.configuracionApp,
            base.configuracionApp,
          ),
          programas: this.limpiarAli(parcial.programas ?? base.programas),
          servicios: base.servicios,
          clientas: this.limpiarAli(parcial.clientas ?? base.clientas),
          tarjetas: this.limpiarAli(parcial.tarjetas ?? base.tarjetas),
          atenciones: this.limpiarAli(parcial.atenciones ?? base.atenciones),
          promociones: this.limpiarAli(parcial.promociones ?? base.promociones),
          testimonios: base.testimonios,
          galeria: base.galeria,
          preguntas: base.preguntas,
          registros: this.limpiarAli(parcial.registros ?? base.registros),
          // Agenda: Supabase es la fuente oficial; no se cachean reservas/bloqueos en el navegador.
          reservas: this.supabase.habilitado ? [] : this.limpiarAli(parcial.reservas ?? base.reservas),
          pagos: this.limpiarAli(parcial.pagos ?? base.pagos),
          movimientos: this.limpiarAli(parcial.movimientos ?? base.movimientos),
          regalos: this.limpiarAli(parcial.regalos ?? base.regalos),
          consentimientos: this.limpiarAli(parcial.consentimientos ?? base.consentimientos),
          horarios: base.horarios,
          fechasBloqueadas: this.supabase.habilitado ? [] : this.limpiarAli(parcial.fechasBloqueadas ?? base.fechasBloqueadas),
        };
      }
    } catch {
      // Si no existe o falla la lectura, usar datos iniciales.
    }
    return base;
  }

  async cargarPublicoDesdeSupabase(): Promise<void> {
    try {
      const [resTarjetas, resEsp, resSrv, resHorarios, resFaq, resPromociones, resContenido, resGaleria, resTestimonios] = await Promise.all([
        this.supabase.client
          .from('tarjetas_fidelizacion')
          .select('*')
          .eq('esta_activa', true),
        this.supabase.client
          .from('especialidades')
          .select('*')
          .eq('esta_activa', true)
          .order('orden'),
        this.supabase.client
          .from('servicios')
          .select('*')
          .eq('esta_publicado', true)
          .eq('esta_activo', true)
          .order('orden'),
        this.supabase.client
          .from('horarios_atencion')
          .select('*')
          .order('dia_semana'),
        this.supabase.client
          .from('preguntas_frecuentes')
          .select('*')
          .eq('esta_publicado', true)
          .order('orden'),
        this.supabase.client
          .from('promociones')
          .select('*')
          .eq('esta_publicado', true)
          .order('orden'),
        this.supabase.client.rpc('obtener_direccion_sitio'),
        this.supabase.client.from('imagenes_galeria').select('*').eq('esta_publicado', true).order('orden'),
        this.supabase.client.from('testimonios').select('*').eq('esta_publicado', true).order('creado_en', { ascending: false }),
      ]);

      const tarjetasDb = (resTarjetas.data ?? []) as DbTarjetaFidelizacion[];
      const espDb = (resEsp.data ?? []) as DbEspecialidad[];
      const srvDb = (resSrv.data ?? []) as DbServicio[];
      const horariosDb = (resHorarios.data ?? []) as DbHorarioAtencion[];
      const faqDb = (resFaq.data ?? []) as DbPreguntaFrecuente[];
      const promocionesDb = (resPromociones.data ?? []) as DbPromocion[];
      const galeriaDb = (resGaleria.data ?? []) as DbImagenGaleria[];
      const testimoniosDb = (resTestimonios.data ?? []) as DbTestimonio[];

      if (!resContenido.error && typeof resContenido.data === 'string') {
        this.configuracion.update((actual) => ({ ...actual, direccion: resContenido.data as string }));
      }

      const codigoAEsp: Record<string, IdEspecialidad> = {
        UNA: 'unas',
        FAC: 'faciales',
        MAS: 'masajes',
        BEL: 'belleza',
      };

      if (tarjetasDb.length > 0 && espDb.length > 0) {
        const programasMapeados: ProgramaFidelizacion[] = tarjetasDb.map((t) => {
          const idEsp = codigoAEsp[t.codigo] ?? 'belleza';
          const base = PROGRAMAS_INICIALES.find((p) => p.idEspecialidad === idEsp);
          const cats = espDb
            .filter((e) => e.tarjeta_fidelizacion_id === t.id)
            .map((e) => e.slug as CategoriaCatalogo);

          return {
            idEspecialidad: idEsp,
            sufijoCodigo: t.codigo as 'UNA' | 'FAC' | 'MAS' | 'BEL',
            nombre: t.nombre,
            subtitulo: base?.subtitulo ?? '',
            visitasRequeridas: t.sellos_requeridos,
            tituloRecompensa: t.descripcion_recompensa ?? base?.tituloRecompensa ?? '',
            descripcionRecompensa: base?.descripcionRecompensa ?? '',
            categoriasIncluidas: cats.length > 0 ? cats : (base?.categoriasIncluidas ?? []),
            avisoCompartido: base?.avisoCompartido,
          };
        });
        this.programas.set(this.limpiarAli(programasMapeados));
      }

      if (srvDb.length > 0) {
        const espPorId = new Map(espDb.map((e) => [e.id, e]));
        const tarjetaPorId = new Map(tarjetasDb.map((t) => [t.id, t]));

        const serviciosMapeados: Servicio[] = srvDb.map((s, idx) => {
          const esp = s.especialidad_id ? espPorId.get(s.especialidad_id) : undefined;
          const tar = s.tarjeta_fidelizacion_id
            ? tarjetaPorId.get(s.tarjeta_fidelizacion_id)
            : undefined;
          const idEsp = (tar ? codigoAEsp[tar.codigo] : undefined) ?? 'faciales';
          const precio = s.precio_clp ?? 0;
          const duracion = s.duracion_minutos ?? 0;
          const beneficios = Array.isArray(s.beneficios) ? (s.beneficios as string[]) : [];

          return {
            id: s.id,
            nombre: s.nombre,
            categoria: (esp?.slug ?? 'faciales') as CategoriaCatalogo,
            especialidadFidelizacion: tar ? idEsp : null,
            descripcion: s.descripcion ?? s.resumen ?? '',
            beneficios,
            duracionTexto: duracion > 0 ? `${duracion} min` : '[Duración por definir]',
            precioTexto: precio > 0 ? `$${precio.toLocaleString('es-CL')}` : '[Precio por definir]',
            precioClp: precio > 0 ? precio : undefined,
            duracionMinutos: duracion > 0 ? duracion : undefined,
            cuidadoPrevio: 'Consultar indicaciones previas con el equipo.',
            cuidadoPosterior: 'Seguir recomendaciones posteriores entregadas en cabina.',
            imagenUrl: s.ruta_imagen ?? SERVICIOS_INICIALES[0].imagenUrl,
            destacado: idx < 3,
            activo: s.esta_activo,
          };
        });
        this.servicios.set(this.limpiarAli(serviciosMapeados));
      }

      if (!resHorarios.error) {
        this.horarios.set(
          horariosDb.map((h) => ({
            id: h.id,
            diaSemana: h.dia_semana,
            abreALas: h.abre_a_las ? h.abre_a_las.slice(0, 5) : undefined,
            cierraALas: h.cierra_a_las ? h.cierra_a_las.slice(0, 5) : undefined,
            estaAbierto: h.esta_abierto,
          }))
        );
      }

      if (!resFaq.error) {
        this.preguntas.set(
          this.limpiarAli(
            faqDb.map((f) => ({
              id: f.id,
              categoria: f.categoria ?? 'General',
              pregunta: f.pregunta,
              respuesta: f.respuesta,
              publicada: f.esta_publicado,
            }))
          )
        );
      }

      if (!resGaleria.error) {
        this.galeria.set(galeriaDb.map((g) => ({
          id: g.id, titulo: g.titulo ?? 'Trabajo', categoria: (espDb.find((e) => e.id === g.especialidad_id)?.slug ?? 'faciales') as CategoriaCatalogo,
          imagenUrl: g.ruta_archivo, autorizada: g.esta_publicado, publicada: g.esta_publicado,
        })));
      }

      if (!resTestimonios.error) {
        this.testimonios.set(testimoniosDb.map((t) => ({
          id: t.id, nombreClienta: t.nombre_autora, comentario: t.contenido,
          calificacion: t.calificacion ?? 5, servicioTexto: 'Atención en estudio',
          autorizado: t.esta_publicado,
        })));
      }

      if (promocionesDb.length > 0) {
        const hoy = new Date().toISOString().slice(0, 10);
        this.promociones.set(
          this.limpiarAli(
            promocionesDb.map((p) => ({
              id: p.id,
              titulo: p.titulo,
              descripcion: p.descripcion ?? '',
              precioOriginalTexto: p.precio_normal_clp ? formatearClp(p.precio_normal_clp) : '',
              precioPromoTexto: p.precio_oferta_clp ? formatearClp(p.precio_oferta_clp) : '',
              condiciones: p.condiciones ?? 'Sujeto a disponibilidad de agenda.',
              vigencia: p.termina_en ? `Hasta ${p.termina_en.slice(0, 10)}` : 'Vigente hasta agotar cupos',
              etiqueta: p.categoria || 'Promoción',
              comienzaEn: p.comienza_en ?? undefined,
              terminaEn: p.termina_en ?? undefined,
              activa:
                (!p.comienza_en || p.comienza_en.slice(0, 10) <= hoy) &&
                (!p.termina_en || p.termina_en.slice(0, 10) >= hoy),
            }))
          )
        );
      }
    } catch {
      // Si falla la lectura remota, se mantienen los datos iniciales locales.
    }
  }

  private escucharContenidoPublicoEnVivo(): void {
    this.canalContenidoPublico = this.supabase.client
      .channel('contenido-publico-en-vivo')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'servicios' },
        () => this.programarRefrescoContenidoPublico()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'imagenes_galeria' },
        () => this.programarRefrescoContenidoPublico()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reservas' },
        () => this.programarRefrescoAgenda()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fechas_bloqueadas' },
        () => this.programarRefrescoAgenda()
      )
      .subscribe();
  }

  private temporizadorRefrescoAgenda: ReturnType<typeof setTimeout> | null = null;
  private programarRefrescoAgenda(): void {
    if (this.temporizadorRefrescoAgenda) clearTimeout(this.temporizadorRefrescoAgenda);
    this.temporizadorRefrescoAgenda = setTimeout(() => {
      this.temporizadorRefrescoAgenda = null;
      void this.cargarAgenda();
      if (this.adminAutenticado()) void this.cargarAdminDesdeSupabase();
    }, 150);
  }

  private programarRefrescoContenidoPublico(): void {
    if (this.temporizadorRefrescoContenido) clearTimeout(this.temporizadorRefrescoContenido);
    this.temporizadorRefrescoContenido = setTimeout(() => {
      this.temporizadorRefrescoContenido = null;
      void this.cargarPublicoDesdeSupabase();
    }, 150);
  }

  agregarTestimonio(entrada: {
    nombreClienta: string;
    servicioTexto: string;
    calificacion: number;
    comentario: string;
  }): ResultadoOperacion<Testimonio> {
    const nombre = entrada.nombreClienta.trim();
    const comentario = entrada.comentario.trim();
    const servicio = entrada.servicioTexto.trim() || 'Atención en estudio';

    if (!nombre || comentario.length < 5) {
      return {
        exito: false,
        mensaje: 'Ingresa tu nombre y un comentario de al menos 5 caracteres.',
      };
    }

    const nuevo: Testimonio = {
      id: `test-${Date.now()}`,
      nombreClienta: nombre,
      servicioTexto: servicio,
      calificacion: Math.min(5, Math.max(1, entrada.calificacion)),
      comentario,
      autorizado: true,
      provisional: false,
    };

    this.testimonios.update((lista) => [nuevo, ...lista]);
    this.registrarLog('Nueva opinión', `${nombre} dejó una reseña (${nuevo.calificacion}★).`, nombre);
    this.guardarEstado();
    if (this.supabase.habilitado) {
      void this.supabase.client.rpc('publicar_testimonio_publico', {
        p_nombre: nombre,
        p_calificacion: nuevo.calificacion,
        p_contenido: comentario,
      });
    }

    return {
      exito: true,
      mensaje: '¡Gracias! Tu opinión ya fue publicada.',
      datos: nuevo,
    };
  }

  generarEnlaceGoogleCalendar(
    titulo: string,
    comienzaIso: string,
    terminaIso: string,
    detalles = ''
  ): string {
    const aFormatoGoogle = (iso: string) =>
      new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const inicio = aFormatoGoogle(comienzaIso);
    const fin = aFormatoGoogle(terminaIso);
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: titulo,
      dates: `${inicio}/${fin}`,
      details: detalles,
      location: this.configuracion().direccion,
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  async enviarEnlaceCorreo(correo: string): Promise<ResultadoOperacion> {
    const limpio = correo.trim().toLowerCase();
    if (!limpio || !limpio.includes('@')) {
      return { exito: false, mensaje: 'Ingresa un correo electrónico válido.' };
    }
    const { error } = await this.supabase.client.auth.signInWithOtp({
      email: limpio,
      options: { emailRedirectTo: window.location.origin + '/mi-cuenta' },
    });
    if (error) {
      return { exito: false, mensaje: `No se pudo enviar el enlace: ${error.message}` };
    }
    return {
      exito: true,
      mensaje: `Te enviamos un enlace de acceso gratuito a ${limpio}. Revisa tu bandeja o spam.`,
    };
  }

  private async cargarAdminDesdeSupabase(): Promise<void> {
    if (!this.supabase.habilitado) return;
    try {
      const [resRes, resCli, resBloq] = await Promise.all([
        this.supabase.client.rpc('listar_reservas_admin'),
        this.supabase.client.rpc('listar_clientas_admin'),
        this.supabase.client.rpc('listar_bloqueos_admin'),
      ]);

      if (resCli.error) console.warn('No se pudieron cargar clientas:', resCli.error.message);
      if (Array.isArray(resCli.data)) {
        const clientasDb: Clienta[] = resCli.data.map((c: Record<string, unknown>) => ({
          id: String(c['id']),
          codigo: String(c['codigo_clienta'] ?? 'ALI-WEB'),
          nombreCompleto: String(c['nombre_completo']),
          telefono: String(c['telefono'] ?? ''),
          correo: c['correo'] ? String(c['correo']) : undefined,
          fechaRegistro: String(c['creado_en'] ?? new Date().toISOString()).slice(0, 10),
          tokenQr: String(c['hash_token_qr'] ?? c['id']),
        }));
        this.clientas.set(clientasDb);
      }

      if (resRes.error) console.warn('No se pudieron cargar reservas:', resRes.error.message);
      if (Array.isArray(resRes.data)) {
        const reservasDb: Reserva[] = resRes.data.map((r: Record<string, unknown>) => ({
          id: String(r['id']),
          idClienta: String(r['clienta_id']),
          idServicio: String(r['servicio_id']),
          duracionMinutosCopia: Number(r['duracion_minutos_copia'] ?? 60),
          estado: (r['estado'] as Reserva['estado']) ?? 'requested',
          comienzaEn: String(r['comienza_en']),
          terminaEn: String(r['termina_en']),
          precioListaCopia: Number(r['precio_lista_copia'] ?? 0),
          precioAcordadoClp: Number(r['precio_acordado_clp'] ?? 0),
          abonoRequeridoClp: Number(r['abono_requerido_clp'] ?? 10000),
          notasClienta: r['notas_clienta'] ? String(r['notas_clienta']) : undefined,
          creadoEn: String(r['creado_en'] ?? new Date().toISOString()),
        }));
        // Reemplaza aunque venga vacío: Supabase es la fuente oficial.
        this.reservas.set(reservasDb);
      }

      if (resBloq.error) console.warn('No se pudieron cargar bloqueos:', resBloq.error.message);
      if (Array.isArray(resBloq.data)) {
        const bloqueosDb: FechaBloqueada[] = resBloq.data.map((b: Record<string, unknown>) => ({
          id: String(b['id']),
          comienzaEn: String(b['comienza_en']),
          terminaEn: String(b['termina_en']),
          motivo: b['motivo'] ? String(b['motivo']) : undefined,
          creadoEn: String(b['creado_en'] ?? new Date().toISOString()),
        }));
        this.fechasBloqueadas.set(bloqueosDb);
      }
    } catch (e) {
      console.warn('No se pudo cargar la administración desde Supabase.', e);
    }
  }

  private async sincronizarServicioSupabase(servicio: Servicio): Promise<{ exito: boolean; mensaje: string; id: string }> {
    try {
      const codigoTarjeta: Record<IdEspecialidad, string> = {
        unas: 'UNA', faciales: 'FAC', masajes: 'MAS', belleza: 'BEL',
      };
      const { data, error } = await this.supabase.client.rpc('guardar_servicio_admin_v2', {
        p_id: servicio.id,
        p_categoria_slug: servicio.categoria,
        p_codigo_tarjeta: servicio.especialidadFidelizacion
          ? codigoTarjeta[servicio.especialidadFidelizacion]
          : null,
        p_nombre: servicio.nombre,
        p_descripcion: servicio.descripcion,
        p_beneficios: servicio.beneficios,
        p_precio_clp: servicio.precioClp ?? 0,
        p_duracion_minutos: servicio.duracionMinutos ?? 60,
        p_ruta_imagen: servicio.imagenUrl,
        p_esta_activo: servicio.activo,
      });
      if (error) return { exito: false, mensaje: error.message, id: servicio.id };
      return { exito: true, mensaje: '', id: String(data ?? servicio.id) };
    } catch {
      return { exito: false, mensaje: 'No se pudo guardar el servicio en Supabase.', id: servicio.id };
    }
  }

  private async iniciarSesionSupabase(): Promise<void> {
    try {
      const { data } = await this.supabase.client.auth.getSession();
      if (data.session?.user) {
        void this.verificarPerfilAdministrador(data.session.user.id);
        await this.cargarClientaPorAuth(data.session.user.id, data.session.user.email ?? '');
      }
      this.supabase.client.auth.onAuthStateChange((evento, sesion) => {
        if (evento === 'SIGNED_OUT' || !sesion?.user) {
          this.adminAutenticado.set(false);
          return;
        }
        if (sesion?.user) {
          // Defer DB reads outside the auth callback to avoid locking the client.
          setTimeout(() => void this.verificarPerfilAdministrador(sesion.user.id), 0);
          void this.cargarClientaPorAuth(sesion.user.id, sesion.user.email ?? '');
        }
      });
    } catch {
      // Si no hay sesión activa en Supabase, continúa con el estado local.
    }
  }

  private async verificarPerfilAdministrador(userId: string): Promise<boolean> {
    try {
      const { data, error } = await this.supabase.client
        .from('perfiles_administradores')
        .select('id, esta_activa')
        .eq('id', userId)
        .eq('esta_activa', true)
        .maybeSingle();
      this.adminAutenticado.set(!error && Boolean(data));
      if (!error && data) {
        void this.cargarContenidoAdminDesdeSupabase();
        void this.cargarAdminDesdeSupabase();
        void this.cargarAgenda();
        this.registrarLog('Inicio de sesión admin', 'Acceso al panel administrativo.', 'Administración');
      }
      return !error && Boolean(data);
    } catch {
      this.adminAutenticado.set(false);
      return false;
    }
  }

  private async cargarContenidoAdminDesdeSupabase(): Promise<void> {
    const [testimonios, preguntas, galeria, especialidades] = await Promise.all([
      this.supabase.client.from('testimonios').select('*').order('creado_en', { ascending: false }),
      this.supabase.client.from('preguntas_frecuentes').select('*').order('orden'),
      this.supabase.client.from('imagenes_galeria').select('*').order('orden'),
      this.supabase.client.from('especialidades').select('id, slug'),
    ]);
    if (!testimonios.error && testimonios.data) this.testimonios.set((testimonios.data as DbTestimonio[]).map((t) => ({
      id: t.id, nombreClienta: t.nombre_autora, comentario: t.contenido, calificacion: t.calificacion ?? 5,
      servicioTexto: 'Atención en estudio', autorizado: t.esta_publicado,
    })));
    if (!preguntas.error && preguntas.data) this.preguntas.set((preguntas.data as DbPreguntaFrecuente[]).map((f) => ({
      id: f.id, categoria: f.categoria ?? 'General', pregunta: f.pregunta, respuesta: f.respuesta, publicada: f.esta_publicado,
    })));
    if (!galeria.error && galeria.data) this.galeria.set((galeria.data as DbImagenGaleria[]).map((g) => ({
      id: g.id, titulo: g.titulo ?? 'Trabajo', categoria: (especialidades.data?.find((e) => e.id === g.especialidad_id)?.slug ?? 'faciales') as CategoriaCatalogo, imagenUrl: g.ruta_archivo,
      autorizada: g.esta_publicado, publicada: g.esta_publicado,
    })));
  }

  private async cargarClientaPorAuth(authUserId: string, correo: string): Promise<void> {
    try {
      const { data } = await this.supabase.client
        .from('clientas')
        .select('id, nombre_completo, telefono, correo, codigo_clienta')
        .eq('usuario_auth_id', authUserId)
        .maybeSingle();

      if (data) {
        const clientaDb: Clienta = {
          id: data.id,
          codigo: data.codigo_clienta ?? 'AS-WEB',
          nombreCompleto: data.nombre_completo,
          telefono: data.telefono ?? '',
          correo: data.correo ?? correo,
          fechaRegistro: new Date().toISOString().slice(0, 10),
          tokenQr: data.id,
        };
        this.clientas.update((lista) => {
          const existe = lista.some((c) => c.id === clientaDb.id);
          return existe
            ? lista.map((c) => (c.id === clientaDb.id ? clientaDb : c))
            : [clientaDb, ...lista];
        });
        this.idClientaActiva.set(clientaDb.id);
        void this.cargarMisReservas();
      }
    } catch {
      // Ignorar si la tabla o sesión aún no están disponibles.
    }
  }

  private async sincronizarFichaClientaSupabase(
    nombreCompleto: string,
    telefono: string,
    correo: string
  ): Promise<void> {
    try {
      const { data } = await this.supabase.client.auth.getSession();
      if (!data.session?.user) return;
      await this.supabase.client.rpc('registrar_mi_ficha_clienta', {
        p_nombre_completo: nombreCompleto,
        p_telefono: telefono,
        p_correo: correo,
      });
    } catch {
      // Si falla la sincronización remota, el registro local sigue operativo.
    }
  }

  private guardarEstado(): void {
    try {
      const payload: Partial<EstadoPersistido> = {
        configuracionApp: this.configuracionApp(),
        programas: this.programas(),
        clientas: this.clientas(),
        tarjetas: this.tarjetas(),
        atenciones: this.atenciones(),
        promociones: this.promociones(),
        registros: this.registros(),
        reservas: this.reservas(),
        pagos: this.pagos(),
        movimientos: this.movimientos(),
        regalos: this.regalos(),
        consentimientos: this.consentimientos(),
        fechasBloqueadas: this.fechasBloqueadas(),
      };
      localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(payload));
    } catch {
      // Ignorar errores de cuota de almacenamiento.
    }
  }
}
