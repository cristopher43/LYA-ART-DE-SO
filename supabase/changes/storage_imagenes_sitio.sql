-- Bucket separado para fotos públicas del catálogo y la galería.
-- Las descargas son públicas para que las clientas vean el contenido.
-- Solo administradoras activas pueden subir, listar o eliminar archivos.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-gallery',
  'site-gallery',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'administradoras suben fotos site gallery'
  ) then
    create policy "administradoras suben fotos site gallery"
      on storage.objects for insert to authenticated
      with check (
        bucket_id = 'site-gallery'
        and (storage.foldername(name))[1] in ('servicios', 'galeria')
        and (select private.is_active_admin())
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'administradoras consultan fotos site gallery'
  ) then
    create policy "administradoras consultan fotos site gallery"
      on storage.objects for select to authenticated
      using (
        bucket_id = 'site-gallery'
        and (storage.foldername(name))[1] in ('servicios', 'galeria')
        and (select private.is_active_admin())
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'administradoras eliminan fotos site gallery'
  ) then
    create policy "administradoras eliminan fotos site gallery"
      on storage.objects for delete to authenticated
      using (
        bucket_id = 'site-gallery'
        and (storage.foldername(name))[1] in ('servicios', 'galeria')
        and (select private.is_active_admin())
      );
  end if;
end;
$$;

-- Habilita avisos en vivo para que las páginas abiertas reflejen cambios
-- de servicios y galería sin que las clientas tengan que recargar.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'servicios'
  ) then
    execute 'alter publication supabase_realtime add table public.servicios';
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'imagenes_galeria'
  ) then
    execute 'alter publication supabase_realtime add table public.imagenes_galeria';
  end if;
end;
$$;
