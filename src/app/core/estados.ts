import {
  EstadoCiclo,
  EstadoMovimientoSaldo,
  EstadoPago,
  EstadoRegalo,
  EstadoReserva,
  MetodoPago,
} from '../modelos';

/**
 * Etiquetas visibles en español para los estados internos en inglés.
 * Los valores internos NUNCA se traducen ni se guardan traducidos.
 */
export const ETIQUETAS_RESERVA: Record<EstadoReserva, string> = {
  requested: 'Solicitada',
  awaiting_deposit: 'Esperando abono',
  confirmed: 'Confirmada',
  finished: 'Finalizada',
  no_show: 'No asistió',
  cancelled: 'Cancelada',
};

export const ETIQUETAS_PAGO: Record<EstadoPago, string> = {
  pending_review: 'Pendiente de revisión',
  validated: 'Validado',
  rejected: 'Rechazado',
  duplicate: 'Duplicado',
};

export const ETIQUETAS_CICLO: Record<EstadoCiclo, string> = {
  active: 'En progreso',
  reward_pending: 'Recompensa lista',
  closed: 'Cerrado',
};

export const ETIQUETAS_REGALO: Record<EstadoRegalo, string> = {
  gift_pending: 'Regalo pendiente',
  redeemed: 'Canjeado',
  expired: 'Expirado',
  cancelled: 'Cancelado',
};

export const ETIQUETAS_MOVIMIENTO: Record<EstadoMovimientoSaldo, string> = {
  credit_in: 'Saldo a favor',
  credit_applied: 'Saldo aplicado',
  refund_requested: 'Devolución solicitada',
  refund_paid: 'Devolución pagada',
  refund_cancelled: 'Devolución cancelada',
};

export const ETIQUETAS_METODO: Record<MetodoPago, string> = {
  transferencia: 'Transferencia',
  efectivo: 'Efectivo',
  debito: 'Débito',
  credito: 'Crédito',
  otro: 'Otro',
};

const BASE = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ';

export const CLASES_RESERVA: Record<EstadoReserva, string> = {
  requested: BASE + 'bg-surface-container-high text-on-surface',
  awaiting_deposit: BASE + 'bg-secondary-container text-on-secondary-container',
  confirmed: BASE + 'bg-primary-fixed text-on-primary-fixed',
  finished: BASE + 'bg-primary/15 text-primary',
  no_show: BASE + 'bg-error-container text-on-error-container',
  cancelled: BASE + 'bg-surface-container text-on-surface-variant',
};

export const CLASES_PAGO: Record<EstadoPago, string> = {
  pending_review: BASE + 'bg-secondary-container text-on-secondary-container',
  validated: BASE + 'bg-primary/15 text-primary',
  rejected: BASE + 'bg-error-container text-on-error-container',
  duplicate: BASE + 'bg-surface-container-high text-on-surface-variant',
};

export const CLASES_CICLO: Record<EstadoCiclo, string> = {
  active: BASE + 'bg-primary-fixed text-on-primary-fixed',
  reward_pending: BASE + 'bg-secondary-container text-on-secondary-container',
  closed: BASE + 'bg-surface-container-highest text-on-surface-variant',
};

export const CLASES_REGALO: Record<EstadoRegalo, string> = {
  gift_pending: BASE + 'bg-secondary-container text-on-secondary-container',
  redeemed: BASE + 'bg-primary/15 text-primary',
  expired: BASE + 'bg-surface-container-high text-on-surface-variant',
  cancelled: BASE + 'bg-error-container text-on-error-container',
};

export const claseReserva = (e: EstadoReserva): string => CLASES_RESERVA[e];
export const clasePago = (e: EstadoPago): string => CLASES_PAGO[e];
export const claseCiclo = (e: EstadoCiclo): string => CLASES_CICLO[e];
export const claseRegalo = (e: EstadoRegalo): string => CLASES_REGALO[e];

export const etiquetaReserva = (e: EstadoReserva): string => ETIQUETAS_RESERVA[e];
export const etiquetaPago = (e: EstadoPago): string => ETIQUETAS_PAGO[e];
export const etiquetaCiclo = (e: EstadoCiclo): string => ETIQUETAS_CICLO[e];
export const etiquetaRegalo = (e: EstadoRegalo): string => ETIQUETAS_REGALO[e];
export const etiquetaMovimiento = (e: EstadoMovimientoSaldo): string => ETIQUETAS_MOVIMIENTO[e];
export const etiquetaMetodo = (e: MetodoPago): string => ETIQUETAS_METODO[e];
