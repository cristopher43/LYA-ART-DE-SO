import { TestBed } from '@angular/core/testing';
import { TiendaAli } from './tienda';
import { SupabaseService } from './core/supabase.service';
import { NotificacionService } from './core/notificacion.service';

const CLAVE = 'ali_beauty_estado_es_v2';
const CLAVE_SESION = 'ali_beauty_sesion_clienta';

describe('TiendaAli — reglas de negocio', () => {
  let tienda: TiendaAli;

  beforeEach(() => {
    localStorage.removeItem(CLAVE);
    localStorage.removeItem(CLAVE_SESION);

    TestBed.configureTestingModule({
      providers: [
        // La capa demo no debe tocar la red en las pruebas unitarias.
        { provide: SupabaseService, useValue: { habilitado: false } },
        { provide: NotificacionService, useValue: { avisarNuevaReserva: async () => undefined } },
      ],
    });
    tienda = TestBed.inject(TiendaAli);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('no permite iniciar sesión con coincidencias parciales', () => {
    expect(tienda.buscarClienta('ali')).toBeNull();
    expect(tienda.buscarClienta('Valentina')).toBeNull();
    expect(tienda.buscarClienta('texto cualquiera')).toBeNull();
    expect(tienda.buscarClienta('')).toBeNull();
  });

  it('permite iniciar sesión con el código exacto o el teléfono completo', () => {
    expect(tienda.buscarClienta('ali-0001')?.codigo).toBe('ALI-0001');
    expect(tienda.buscarClienta('+56987654321')?.codigo).toBe('ALI-0002');
  });

  it('rechaza sellar una atención con un pago pendiente de revisión', () => {
    const res = tienda.registrarAtencion({
      idClienta: 'cli-1',
      idServicio: 'srv-facial-limpieza',
      idPago: 'pay-3',
      fechaRealizada: '2026-12-11',
    });
    expect(res.exito).toBe(false);
    expect(res.mensaje).toContain('validado');
  });

  it('suma el sello solo con un pago validado y lo marca como aplicado', () => {
    const antes = tienda.obtenerTarjetaActivaEspecialidad('cli-1', 'faciales')!;
    const res = tienda.registrarAtencion({
      idClienta: 'cli-1',
      idServicio: 'srv-facial-limpieza',
      idPago: 'pay-1',
      fechaRealizada: '2026-12-11',
    });
    expect(res.exito).toBe(true);
    const despues = tienda.obtenerTarjetaActivaEspecialidad('cli-1', 'faciales')!;
    expect(despues.sellos.length).toBe(antes.sellos.length + 1);
    expect(tienda.pagos().find((p) => p.id === 'pay-1')?.idAtencion).toBeTruthy();
  });

  it('bloquea nuevos sellos cuando la tarjeta tiene una recompensa pendiente', () => {
    const res = tienda.registrarAtencion({
      idClienta: 'cli-2',
      idServicio: 'srv-facial-limpieza',
      idPago: 'pay-5',
      fechaRealizada: '2026-12-11',
    });
    expect(res.exito).toBe(false);
    expect(res.mensaje).toContain('pendiente de canje');
  });

  it('registra el excedente de una reserva como saldo a favor', () => {
    const saldoPrevio = tienda.saldoClienta('cli-1');
    const registro = tienda.registrarPago({
      idClienta: 'cli-1',
      idReserva: 'res-3',
      montoClp: 40000,
      metodo: 'transferencia',
    });
    expect(registro.exito).toBe(true);
    const pagoExtra = registro.datos!;
    const validado = tienda.validarPago(pagoExtra.id);
    expect(validado.exito).toBe(true);
    expect(tienda.excedenteReserva('res-3')).toBe(10000);

    const res = tienda.resolverExcedente(pagoExtra.id, 'credit');
    expect(res.exito).toBe(true);
    expect(tienda.saldoClienta('cli-1')).toBe(saldoPrevio + 10000);
  });
});
