import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { TiendaAli } from '../tienda';

@Component({
  selector: 'app-detalle-servicio',
  imports: [RouterLink],
  templateUrl: './detalle-servicio.html',
  styleUrl: './detalle-servicio.css',
})
export class DetalleServicio {
  readonly tienda = inject(TiendaAli);
  private readonly ruta = inject(ActivatedRoute);
  private readonly idServicio = toSignal(
    this.ruta.paramMap.pipe(map((p) => p.get('id') ?? ''))
  );

  readonly servicio = computed(() =>
    this.tienda.servicios().find((s) => s.id === this.idServicio())
  );
}
