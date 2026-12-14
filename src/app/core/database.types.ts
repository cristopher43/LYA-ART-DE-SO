/**
 * Tipos de las filas reales de Supabase (esquema `public`).
 *
 * Fuente: inspección del proyecto `scescgipbvagiuspkyso`.
 * Cuando generes los tipos oficiales con:
 *   npx supabase gen types typescript --linked > src/app/core/database.types.ts
 * puedes reemplazar este archivo, pero mantén la misma nomenclatura para
 * no romper los servicios que ya lo consumen.
 *
 * Convención:
 * - Las columnas usan snake_case, tal como existen en PostgreSQL.
 * - Los estados internos usan los valores en inglés definidos en la base.
 */

export type DbUuid = string;

export interface DbPerfilAdministrador {
  id: DbUuid;
  nombre_completo: string;
  correo: string;
  esta_activa: boolean;
  creado_en: string;
}

export interface DbClienta {
  id: DbUuid;
  usuario_auth_id: DbUuid | null;
  codigo_clienta: string;
  nombre_completo: string;
  telefono: string;
  correo: string | null;
  hash_token_qr: string;
  qr_generado_en: string | null;
  esta_activa: boolean;
  creado_en: string;
  actualizado_en: string;
}

export interface DbConsentimiento {
  id: DbUuid;
  clienta_id: DbUuid;
  finalidad: string;
  otorgado: boolean;
  version_texto_legal: string;
  hash_texto_legal: string;
  origen: string;
  registrado_por: DbUuid | null;
  creado_en: string;
}

export interface DbTarjetaFidelizacion {
  id: DbUuid;
  codigo: string;
  nombre: string;
  sellos_requeridos: number;
  descripcion_recompensa: string | null;
  dias_vigencia: number;
  esta_activa: boolean;
}

export interface DbEspecialidad {
  id: DbUuid;
  tarjeta_fidelizacion_id: DbUuid;
  nombre: string;
  slug: string;
  descripcion: string | null;
  orden: number;
  esta_activa: boolean;
}

export interface DbServicio {
  id: DbUuid;
  especialidad_id: DbUuid;
  tarjeta_fidelizacion_id: DbUuid | null;
  nombre: string;
  resumen: string | null;
  descripcion: string | null;
  beneficios: unknown;
  ruta_imagen: string | null;
  precio_clp: number | null;
  duracion_minutos: number | null;
  esta_publicado: boolean;
  esta_activo: boolean;
  orden: number;
}

export interface DbPromocion {
  id: DbUuid;
  categoria: string | null;
  titulo: string;
  descripcion: string | null;
  precio_normal_clp: number | null;
  precio_oferta_clp: number | null;
  condiciones: string | null;
  comienza_en: string | null;
  termina_en: string | null;
  esta_publicado: boolean;
  orden: number;
}

export interface DbContenidoSitio {
  id: DbUuid;
  clave: string;
  valor: unknown;
  actualizado_por: DbUuid | null;
  actualizado_en: string;
}

export interface DbPreguntaFrecuente {
  id: DbUuid;
  categoria: string | null;
  pregunta: string;
  respuesta: string;
  orden: number;
  esta_publicado: boolean;
}

export interface DbTestimonio {
  id: DbUuid;
  clienta_id: DbUuid;
  nombre_autora: string;
  servicio_id: DbUuid | null;
  calificacion: number | null;
  contenido: string;
  esta_publicado: boolean;
  creado_en: string;
}

export interface DbImagenGaleria {
  id: DbUuid;
  clienta_id: DbUuid | null;
  muestra_clienta: boolean;
  especialidad_id: DbUuid | null;
  ruta_archivo: string;
  titulo: string | null;
  texto_alternativo: string | null;
  esta_publicado: boolean;
  orden: number;
}

export interface DbHorarioAtencion {
  id: DbUuid;
  dia_semana: number;
  abre_a_las: string | null;
  cierra_a_las: string | null;
  esta_abierto: boolean;
}

export interface DbFechaBloqueada {
  id: DbUuid;
  comienza_en: string;
  termina_en: string;
  motivo: string | null;
  creado_por: DbUuid;
}

export interface DbReserva {
  id: DbUuid;
  clienta_id: DbUuid;
  servicio_id: DbUuid;
  duracion_minutos_copia: number;
  estado: string;
  comienza_en: string;
  termina_en: string;
  precio_lista_copia: number;
  precio_acordado_clp: number;
  abono_requerido_clp: number;
  vence_abono_en: string | null;
  excepcion_abono_por: DbUuid | null;
  motivo_excepcion_abono: string | null;
  notas_clienta: string | null;
  notas_administracion: string | null;
  confirmado_por: DbUuid | null;
  confirmado_en: string | null;
  cancelado_en: string | null;
  motivo_cancelacion: string | null;
  creado_en: string;
}

export interface DbAtencion {
  id: DbUuid;
  clienta_id: DbUuid;
  reserva_id: DbUuid | null;
  servicio_id: DbUuid;
  especialidad_id: DbUuid;
  precio_acordado_clp: number;
  realizado_en: string;
  notas: string | null;
  registrado_por: DbUuid;
  creado_en: string;
}

export interface DbPago {
  id: DbUuid;
  clienta_id: DbUuid;
  reserva_id: DbUuid | null;
  atencion_id: DbUuid | null;
  monto_clp: number;
  monto_aplicado_clp: number | null;
  metodo: string;
  referencia_transferencia: string | null;
  ruta_comprobante: string | null;
  estado: string;
  pago_duplicado_de_id: DbUuid | null;
  pagado_en: string;
  registrado_por: DbUuid;
  revisado_por: DbUuid | null;
  revisado_en: string | null;
  nota_revision: string | null;
  creado_en: string;
}

export interface DbMovimientoSaldo {
  id: DbUuid;
  clienta_id: DbUuid;
  tipo_movimiento: string;
  monto_clp: number;
  pago_id: DbUuid | null;
  movimiento_relacionado_id: DbUuid | null;
  nota: string | null;
  creado_por: DbUuid;
  creado_en: string;
}

export interface DbCicloFidelizacion {
  id: DbUuid;
  clienta_id: DbUuid;
  tarjeta_fidelizacion_id: DbUuid;
  numero_ciclo: number;
  estado: string;
  sellos_requeridos_copia: number;
  iniciado_en: string;
  vence_en: string;
  completado_en: string | null;
  descripcion_recompensa_copia: string | null;
  cerrado_en: string | null;
  motivo_cierre: string | null;
  canjeado_por: DbUuid | null;
  nombre_quien_canjea: string | null;
}

export interface DbSelloFidelizacion {
  id: DbUuid;
  ciclo_id: DbUuid;
  atencion_id: DbUuid;
  posicion: number;
  creado_por: DbUuid;
  creado_en: string;
  anulado_en: string | null;
  motivo_anulacion: string | null;
  anulado_por: DbUuid | null;
}

export interface DbRegaloRecompensa {
  id: DbUuid;
  ciclo_id: DbUuid;
  clienta_regaladora_id: DbUuid;
  hash_codigo: string;
  estado: string;
  vence_en: string;
  nombre_destinataria: string | null;
  nombre_persona_autorizada: string | null;
  nota_autorizacion: string | null;
  autorizacion_registrada_por: DbUuid | null;
  autorizacion_registrada_en: string | null;
  canjeado_en: string | null;
  canjeado_por: DbUuid | null;
  cancelado_en: string | null;
  cancelado_por: DbUuid | null;
  motivo_cancelacion: string | null;
  creado_en: string;
}

export interface DbConfiguracionAplicacion {
  clave: string;
  valor: unknown;
  descripcion: string | null;
  actualizado_por: DbUuid | null;
  actualizado_en: string;
}

export interface DbRegistroAuditoria {
  id: number;
  tipo_actor: string;
  administrador_id: DbUuid | null;
  clienta_id: DbUuid | null;
  accion: string;
  tabla_entidad: string;
  entidad_id: DbUuid | null;
  datos_anteriores: unknown;
  datos_nuevos: unknown;
  motivo: string | null;
  creado_en: string;
}

export interface DbSchemaPublic {
  perfiles_administradores: DbPerfilAdministrador;
  clientas: DbClienta;
  consentimientos: DbConsentimiento;
  tarjetas_fidelizacion: DbTarjetaFidelizacion;
  especialidades: DbEspecialidad;
  servicios: DbServicio;
  promociones: DbPromocion;
  contenido_sitio: DbContenidoSitio;
  preguntas_frecuentes: DbPreguntaFrecuente;
  testimonios: DbTestimonio;
  imagenes_galeria: DbImagenGaleria;
  horarios_atencion: DbHorarioAtencion;
  fechas_bloqueadas: DbFechaBloqueada;
  reservas: DbReserva;
  atenciones: DbAtencion;
  pagos: DbPago;
  movimientos_saldo_clientas: DbMovimientoSaldo;
  ciclos_fidelizacion: DbCicloFidelizacion;
  sellos_fidelizacion: DbSelloFidelizacion;
  regalos_recompensas: DbRegaloRecompensa;
  configuracion_aplicacion: DbConfiguracionAplicacion;
  registros_auditoria: DbRegistroAuditoria;
}

export type DbTabla = keyof DbSchemaPublic;
export type DbFila<T extends DbTabla> = DbSchemaPublic[T];
