export type IdEspecialidad = 'unas' | 'faciales' | 'masajes' | 'belleza';

export type CategoriaCatalogo =
  | 'unas'
  | 'faciales'
  | 'masajes'
  | 'maquillaje'
  | 'pestanas'
  | (string & {});

/**
 * Estados internos alineados con Supabase.
 * La UI los traduce a español en `estados.ts`.
 */
export type EstadoCiclo = 'active' | 'reward_pending' | 'closed';
export type EstadoTarjeta = EstadoCiclo;

export type EstadoReserva =
  | 'requested'
  | 'awaiting_deposit'
  | 'confirmed'
  | 'finished'
  | 'no_show'
  | 'cancelled';

export type EstadoPago =
  | 'pending_review'
  | 'validated'
  | 'rejected'
  | 'duplicate';

export type EstadoRegalo =
  | 'gift_pending'
  | 'redeemed'
  | 'expired'
  | 'cancelled';

export type EstadoMovimientoSaldo =
  | 'credit_in'
  | 'credit_applied'
  | 'refund_requested'
  | 'refund_paid'
  | 'refund_cancelled';

export type MetodoPago =
  | 'transferencia'
  | 'efectivo'
  | 'debito'
  | 'credito'
  | 'otro';

export interface ProgramaFidelizacion {
  idEspecialidad: IdEspecialidad;
  sufijoCodigo: 'UNA' | 'FAC' | 'MAS' | 'BEL';
  nombre: string;
  subtitulo: string;
  visitasRequeridas: number;
  tituloRecompensa: string;
  descripcionRecompensa: string;
  categoriasIncluidas: CategoriaCatalogo[];
  avisoCompartido?: string;
}

export interface Servicio {
  id: string;
  nombre: string;
  categoria: CategoriaCatalogo;
  especialidadFidelizacion: IdEspecialidad | null;
  descripcion: string;
  beneficios: string[];
  duracionTexto: string;
  precioTexto: string;
  /** Valores numéricos alineados con la base: CLP y minutos. */
  precioClp?: number;
  precioAproximado?: boolean;
  duracionMinutos?: number;
  cuidadoPrevio: string;
  cuidadoPosterior: string;
  imagenUrl: string;
  destacado: boolean;
  activo: boolean;
}

export interface Clienta {
  id: string;
  codigo: string;
  nombreCompleto: string;
  telefono: string;
  correo?: string;
  fechaRegistro: string;
  tokenQr: string;
}

export interface Sello {
  id: string;
  idAtencion: string;
  idServicio: string;
  nombreServicio: string;
  fecha: string;
  notas?: string;
}

export interface TarjetaFidelizacion {
  id: string;
  idClienta: string;
  idEspecialidad: IdEspecialidad;
  numeroCiclo: number;
  codigoTarjeta: string;
  estado: EstadoTarjeta;
  visitasRequeridas: number;
  tituloRecompensa: string;
  sellos: Sello[];
  fechaCompletada?: string;
  fechaCanje?: string;
  motivoCierre?: string;
  fechaCreacion: string;
}

export interface Atencion {
  id: string;
  idClienta: string;
  idServicio: string;
  nombreServicio: string;
  idEspecialidad?: IdEspecialidad;
  idTarjeta?: string;
  idReserva?: string;
  idPago?: string;
  fechaRealizada: string;
  fechaCreacion: string;
  estado: 'confirmed' | 'corrected';
  motivoCorreccion?: string;
  claveOperacion?: string;
}

/**
 * Entidades alineadas con las tablas de Supabase.
 * Se usan nombres en camelCase en Angular y estados internos en inglés;
 * la traducción a español vive en `core/estados.ts`.
 */
export interface Reserva {
  id: string;
  idClienta: string;
  idServicio: string;
  duracionMinutosCopia: number;
  estado: EstadoReserva;
  comienzaEn: string;
  terminaEn: string;
  precioListaCopia: number;
  precioAcordadoClp: number;
  abonoRequeridoClp: number;
  venceAbonoEn?: string;
  notasClienta?: string;
  notasAdministracion?: string;
  confirmadoEn?: string;
  canceladoEn?: string;
  motivoCancelacion?: string;
  creadoEn: string;
}

export interface Pago {
  id: string;
  idClienta: string;
  idReserva?: string;
  idAtencion?: string;
  montoClp: number;
  montoAplicadoClp?: number;
  metodo: MetodoPago;
  referenciaTransferencia?: string;
  rutaComprobante?: string;
  estado: EstadoPago;
  pagoDuplicadoDeId?: string;
  pagadoEn: string;
  revisadoEn?: string;
  notaRevision?: string;
  creadoEn: string;
}

export interface MovimientoSaldo {
  id: string;
  idClienta: string;
  tipoMovimiento: EstadoMovimientoSaldo;
  montoClp: number;
  idPago?: string;
  idMovimientoRelacionado?: string;
  nota?: string;
  creadoEn: string;
}

export interface RegaloRecompensa {
  id: string;
  idCiclo: string;
  idClientaRegaladora: string;
  /** En la base real se guarda `hash_codigo`; en el demo guardamos el código legible. */
  codigo: string;
  estado: EstadoRegalo;
  venceEn: string;
  nombreDestinataria?: string;
  nombrePersonaAutorizada?: string;
  notaAutorizacion?: string;
  canjeadoEn?: string;
  canceladoEn?: string;
  motivoCancelacion?: string;
  creadoEn: string;
}

export type FinalidadConsentimiento =
  | 'testimonio'
  | 'galeria'
  | 'tratamiento_datos'
  | 'comunicaciones';

export interface Consentimiento {
  id: string;
  idClienta: string;
  finalidad: FinalidadConsentimiento;
  otorgado: boolean;
  versionTextoLegal: string;
  origen: string;
  creadoEn: string;
}

export interface HorarioAtencion {
  diaSemana: number;
  abreALas?: string;
  cierraALas?: string;
  estaAbierto: boolean;
}

export interface FechaBloqueada {
  id: string;
  comienzaEn: string;
  terminaEn: string;
  motivo?: string;
  creadoEn: string;
}

export interface ConfiguracionApp {
  nombreNegocio: string;
  telefonoWhatsapp: string;
  correoContacto: string;
  abonoRequeridoClp: number;
  diasVigenciaRecompensa: number;
  horasMinimasCancelacion: number;
  datosTransferencia: {
    banco: string;
    titular: string;
    cuenta: string;
    rut: string;
  };
}

export interface ResumenSaldo {
  aFavor: number;
  devolucionesPendientes: number;
  totalCreditos: number;
  totalAplicado: number;
}

export interface Promocion {
  id: string;
  titulo: string;
  descripcion: string;
  precioOriginalTexto: string;
  precioPromoTexto: string;
  condiciones: string;
  vigencia: string;
  etiqueta: string;
  activa: boolean;
  comienzaEn?: string;
  terminaEn?: string;
}

export interface Testimonio {
  id: string;
  nombreClienta: string;
  calificacion: number;
  comentario: string;
  servicioTexto: string;
  autorizado: boolean;
  provisional?: boolean;
}

export interface ImagenGaleria {
  id: string;
  titulo: string;
  categoria: CategoriaCatalogo;
  imagenUrl: string;
  autorizada: boolean;
  publicada?: boolean;
}

export interface PreguntaFrecuente {
  id: string;
  categoria: string;
  pregunta: string;
  respuesta: string;
  publicada?: boolean;
}

export interface RegistroActividad {
  id: string;
  fechaHora: string;
  accion: string;
  detalle: string;
  autor: string;
}

export interface Politica {
  titulo: string;
  icono: string;
  contenido: string;
}

export interface ConfiguracionSitio {
  nombreMarca: string;
  esNombreProvisional: boolean;
  telefonoWhatsapp: string;
  usuarioInstagram: string;
  urlInstagram: string;
  direccion: string;
  horarios: string;
  saludoPresentacion: string;
  biografia: string;
  certificaciones: string[];
  politicas: Politica[];
}
