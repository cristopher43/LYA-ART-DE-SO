import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

export interface DatosAvisoReserva {
  nombreClienta: string;
  telefonoClienta: string;
  servicio: string;
  fechaHora: string;
  notas?: string;
}

@Injectable({ providedIn: 'root' })
export class NotificacionService {
  /**
   * Envía un correo automático usando EmailJS (plan gratuito, directo desde el navegador).
   * Si aún no están configurados los IDs en environment.ts, no hace nada y no rompe la reserva.
   */
  async avisarNuevaReserva(datos: DatosAvisoReserva): Promise<void> {
    const cfg = (
      environment as {
        emailjs?: { serviceId?: string; templateId?: string; publicKey?: string };
      }
    ).emailjs;
    if (!cfg?.serviceId || !cfg?.templateId || !cfg?.publicKey) {
      return;
    }

    try {
      await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: cfg.serviceId,
          template_id: cfg.templateId,
          user_id: cfg.publicKey,
          template_params: {
            nombre_clienta: datos.nombreClienta,
            telefono_clienta: datos.telefonoClienta,
            servicio: datos.servicio,
            fecha_hora: datos.fechaHora,
            notas: datos.notas || 'Sin notas adicionales',
          },
        }),
      });
    } catch {
      // Si falla el envío del correo, la reserva igual queda guardada.
    }
  }
}
