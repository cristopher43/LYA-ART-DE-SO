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
  readonly bucketImagenesSitio = 'site-gallery';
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

  async subirImagenSitio(
    archivo: File,
    carpeta: 'servicios' | 'galeria'
  ): Promise<{ ruta: string; url: string }> {
    const extensiones: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };
    if (!extensiones[archivo.type]) throw new Error('Elige una imagen JPG, PNG o WebP.');
    if (archivo.size > 6 * 1024 * 1024) throw new Error('La imagen debe pesar 6 MB o menos.');

    const ruta = `${carpeta}/${crypto.randomUUID()}.${extensiones[archivo.type]}`;
    const { data, error } = await this.client.storage
      .from(this.bucketImagenesSitio)
      .upload(ruta, archivo, { contentType: archivo.type, upsert: false });
    if (error) throw new Error(error.message);
    return { ruta: data.path, url: this.getPublicUrl(this.bucketImagenesSitio, data.path) };
  }

  urlImagenSitio(ruta: string | null | undefined): string {
    if (!ruta) return '';
    if (/^data:/i.test(ruta)) return '';
    if (/^(https?:|blob:)/i.test(ruta)) return ruta;
    return this.getPublicUrl(this.bucketImagenesSitio, ruta);
  }
}
