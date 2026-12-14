import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./inicio/inicio').then((m) => m.Inicio),
    title: 'Art de Soi — Inicio',
  },
  {
    path: 'servicios',
    loadComponent: () => import('./catalogo/catalogo').then((m) => m.Catalogo),
    title: 'Catálogo de Servicios — Art de Soi',
  },
  {
    path: 'servicios/:id',
    loadComponent: () =>
      import('./detalle-servicio/detalle-servicio').then((m) => m.DetalleServicio),
    title: 'Detalle de Tratamiento — Art de Soi',
  },
  {
    path: 'promociones',
    loadComponent: () => import('./promociones/promociones').then((m) => m.Promociones),
    title: 'Promociones — Art de Soi',
  },
  {
    path: 'galeria',
    loadComponent: () => import('./galeria/galeria').then((m) => m.Galeria),
    title: 'Galería de Trabajos — Art de Soi',
  },
  {
    path: 'sobre-el-estudio',
    loadComponent: () => import('./sobre-ali/sobre-ali').then((m) => m.SobreAli),
    title: 'Sobre el Estudio — Art de Soi',
  },
  {
    path: 'opiniones',
    loadComponent: () => import('./opiniones/opiniones').then((m) => m.Opiniones),
    title: 'Opiniones de Clientas — Art de Soi',
  },
  {
    path: 'preguntas-frecuentes',
    loadComponent: () =>
      import('./preguntas-frecuentes/preguntas-frecuentes').then((m) => m.PreguntasFrecuentes),
    title: 'Preguntas Frecuentes — Art de Soi',
  },
  {
    path: 'politicas',
    loadComponent: () => import('./politicas/politicas').then((m) => m.Politicas),
    title: 'Políticas de Reserva — Art de Soi',
  },
  {
    path: 'contacto',
    loadComponent: () => import('./contacto/contacto').then((m) => m.Contacto),
    title: 'Contacto y Ubicación — Art de Soi',
  },
  {
    path: 'fidelizacion',
    loadComponent: () => import('./fidelizacion/fidelizacion').then((m) => m.Fidelizacion),
    title: 'Mis Tarjetas — Art de Soi',
  },
  {
    path: 'reservar',
    loadComponent: () => import('./reservar/reservar').then((m) => m.Reservar),
    title: 'Solicitar Hora — Art de Soi',
  },
  {
    path: 'ingresar',
    loadComponent: () => import('./ingreso/ingreso').then((m) => m.Ingreso),
    title: 'Ingresar a Mi Cuenta — Art de Soi',
  },
  {
    path: 'mi-cuenta',
    loadComponent: () => import('./mi-cuenta/mi-cuenta').then((m) => m.MiCuenta),
    title: 'Mi Cuenta — Art de Soi',
  },
  {
    path: 'admin',
    loadComponent: () => import('./panel-admin/panel-admin').then((m) => m.PanelAdmin),
    title: 'Panel Administrativo — Art de Soi',
  },
  {
    path: 'restablecer-contrasena',
    loadComponent: () =>
      import('./restablecer-contrasena/restablecer-contrasena').then((m) => m.RestablecerContrasena),
    title: 'Crear contraseña nueva — Art de Soi',
  },
  { path: '**', redirectTo: '' },
];
