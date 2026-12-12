/**
 * Configuración de desarrollo.
 *
 * La `publishableKey` es pública y puede viajar al frontend.
 * NUNCA agregues aquí la `service_role` ni claves secretas.
 */
export const environment = {
  production: false,
  supabaseUrl: 'https://scescgipbvagiuspkyso.supabase.co',
  supabasePublishableKey: 'sb_publishable_ZWa9t2dhNkuEw1SqGtI3zw_Sh5dpkny',
  /**
   * Mientras no existan datos ni cuentas reales, la app usa la capa demo.
   * Al cargar el seed y las cuentas de prueba, cambia a true para leer
   * contenido público y operar contra Supabase.
   */
  useSupabase: true,
  /**
   * Configuración gratuita de EmailJS para avisar por correo cuando llega una reserva.
   * Pega aquí tus 3 códigos desde https://www.emailjs.com/
   */
  emailjs: {
    serviceId: 'service_0nwmb1r',
    templateId: 'template_49aoawn',
    publicKey: 'p818pgJ1bRe3W3jxR',
  },
};
