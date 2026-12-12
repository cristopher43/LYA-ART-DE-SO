import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

/**
 * Punto único de conexión con Supabase.
 *
 * Solo se usa la clave pública (publishable). Las operaciones sensibles
 * (validar pagos, generar sellos, canjear regalos) deben resolverse en
 * funciones RPC/Edge Functions del servidor, nunca desde Angular.
 */
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly client: SupabaseClient = createClient(
    environment.supabaseUrl,
    environment.supabasePublishableKey,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    }
  );

  readonly habilitado = environment.useSupabase;

  getPublicUrl(bucket: string, ruta: string): string {
    const { data } = this.client.storage.from(bucket).getPublicUrl(ruta);
    return data.publicUrl;
  }

  async firmarUrlPrivada(bucket: string, ruta: string, segundos = 60): Promise<string | null> {
    const { data, error } = await this.client.storage
      .from(bucket)
      .createSignedUrl(ruta, segundos);
    if (error) return null;
    return data.signedUrl;
  }
}
