import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdminLayoutComponent } from '../../../components/Administrador/admin-layout/admin-layout';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { DatosService } from '../../../core/datos.service';
import { CarreraApi } from '../../../core/models';

export interface Actividad {
  id: number;
  nombre: string;
  creditos: number;
  carrera: string;
}

@Component({
  imports: [ReactiveFormsModule, AdminLayoutComponent],
  selector: 'app-actividades-culturales',
  styleUrl: './actividades-culturales.css',
  templateUrl: './actividades-culturales.html',
})
export class ActividadesCulturales implements OnInit {
  readonly titulo = 'Actividades Culturales';
  readonly categoria = 'culturales';

  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly datos = inject(DatosService);
  private readonly auth = inject(AuthService);

  private readonly tamanoPagina = 10;
  private carrerasApi: CarreraApi[] = [];
  private actividadEnEdicion: number | null = null;

  readonly creditosMin = 1;
  readonly creditosMax = 10;

  readonly carreras: string[] = ['Ninguna'];
  readonly actividades = signal<Actividad[]>([]);
  readonly paginaActual = signal(1);

  readonly terminoUi = signal('');
  readonly carreraUi = signal('');
  readonly actividadesVisibles = computed(() => {
    const termino = this.terminoUi().trim().toLocaleLowerCase('es');
    const carrera = this.carreraUi();
    return this.actividades().filter((actividad) => {
      const coincideTexto = !termino || [actividad.nombre, actividad.carrera].some((valor) =>
        valor.toLocaleLowerCase('es').includes(termino)
      );
      const coincideCarrera = !carrera || actividad.carrera === carrera;
      return coincideTexto && coincideCarrera;
    });
  });

  readonly paginas = computed<(number | string)[]>(() => {
    const total = Math.max(1, Math.ceil(this.actividadesVisibles().length / this.tamanoPagina));
    if (total <= 5) return Array.from({ length: total }, (_, indice) => indice + 1);
    return [1, 2, '...', total - 1, total];
  });

  readonly mostrarModalCrear = signal(false);
  readonly mostrarModalEditar = signal(false);
  readonly mostrarExito = signal(false);
  readonly mostrarConfirmarEliminar = signal(false);
  readonly actividadPorEliminar = signal<Actividad | null>(null);
  readonly mensajeExito = signal('¡Actividad Guardada!');

  readonly formularioBusqueda = new FormGroup({
    busqueda: new FormControl('', { nonNullable: true }),
  });

  readonly formulario = new FormGroup({
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    carrera: new FormControl('Ninguna', { nonNullable: true }),
    creditos: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(this.creditosMin), Validators.max(this.creditosMax)],
    }),
  });

  ngOnInit(): void {
    forkJoin([this.datos.actividades(), this.datos.listarCarreras()]).subscribe({
      next: ([actividades, carreras]) => {
        this.carrerasApi = carreras;
        this.carreras.length = 0;
        this.carreras.push('Ninguna', ...carreras.map((carrera) => carrera.nombre));
        this.actividades.set(
          actividades
            .filter((actividad) => actividad.categoria === this.categoria)
            .map((actividad) => ({
              id: actividad.id,
              nombre: actividad.nombre,
              creditos: actividad.creditos,
              carrera: actividad.carrera || 'Ninguna',
            })),
        );
      },
      error: (error) => this.mostrarError(error),
    });
  }

  private cargarActividades(): void {
    this.datos.actividades().subscribe({
      next: (actividades) =>
        this.actividades.set(
          actividades
            .filter((actividad) => actividad.categoria === this.categoria)
            .map((actividad) => ({
              id: actividad.id,
              nombre: actividad.nombre,
              creditos: actividad.creditos,
              carrera: actividad.carrera || 'Ninguna',
            })),
        ),
      error: (error) => this.mostrarError(error),
    });
  }

  private mostrarError(error: unknown): void {
    this.mensajeExito.set(this.api.mensaje(error));
    this.mostrarExito.set(true);
  }

  buscar(): void {
    const { busqueda } = this.formularioBusqueda.getRawValue();
    this.terminoUi.set(busqueda ?? '');
  }

  irAPagina(pagina: number | string): void {
    if (typeof pagina !== 'number') return;
    this.paginaActual.set(pagina);
  }

  filtrar(): void {
  }

  alCambiarBusqueda(valor: string): void {
    this.terminoUi.set(valor);
  }

  elegirCarrera(valor: string): void {
    this.carreraUi.set(valor);
  }

  limpiarFiltrosUi(): void {
    this.terminoUi.set('');
    this.carreraUi.set('');
    this.formularioBusqueda.controls.busqueda.setValue('');
  }

  get hayFiltrosUi(): boolean {
    return Boolean(this.terminoUi() || this.carreraUi());
  }

  verGrupos(actividad: Actividad): void {
    this.router.navigate(['/administrador/actividades', this.categoria, actividad.id, 'grupos']);
  }

  volver(): void {
    void this.router.navigate(['/administrador', 'administrar-actividades']);
  }

  pedirConfirmacionEliminar(actividad: Actividad): void {
    this.actividadPorEliminar.set(actividad);
    this.mostrarConfirmarEliminar.set(true);
  }

  cerrarConfirmarEliminar(): void {
    this.mostrarConfirmarEliminar.set(false);
    this.actividadPorEliminar.set(null);
  }

  confirmarEliminar(): void {
    const actividad = this.actividadPorEliminar();
    if (!actividad) return;

    this.datos.eliminarActividad(actividad.id).subscribe({
      next: () => {
        this.cerrarConfirmarEliminar();
        this.mensajeExito.set('Actividad eliminada correctamente.');
        this.mostrarExito.set(true);
        this.cargarActividades();
      },
      error: (error) => {
        this.cerrarConfirmarEliminar();
        this.mostrarError(error);
      },
    });
  }

  abrirModalCrear(): void {
    this.formulario.reset({ nombre: '', carrera: 'Ninguna', creditos: 1 });
    this.mostrarModalEditar.set(false);
    this.mostrarModalCrear.set(true);
  }

  abrirModalEditar(actividad: Actividad): void {
    this.actividadEnEdicion = actividad.id;
    this.formulario.reset({
      nombre: actividad.nombre,
      carrera: actividad.carrera,
      creditos: actividad.creditos,
    });
    this.mostrarModalCrear.set(false);
    this.mostrarModalEditar.set(true);
  }

  cerrarModal(): void {
    this.mostrarModalCrear.set(false);
    this.mostrarModalEditar.set(false);
    this.actividadEnEdicion = null;
  }

  cerrarExito(): void {
    this.mostrarExito.set(false);
  }

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    if (this.mostrarExito()) {
      this.cerrarExito();
    } else if (this.mostrarConfirmarEliminar()) {
      this.cerrarConfirmarEliminar();
    } else if (this.mostrarModalCrear() || this.mostrarModalEditar()) {
      this.cerrarModal();
    }
  }

  incrementarCreditos(): void {
    const { creditos } = this.formulario.controls;
    creditos.setValue(Math.min(this.creditosMax, (Number(creditos.value) || 0) + 1));
  }

  decrementarCreditos(): void {
    const { creditos } = this.formulario.controls;
    creditos.setValue(Math.max(this.creditosMin, (Number(creditos.value) || 0) - 1));
  }

  onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();
    const payload = {
      nombre: valores.nombre.trim(),
      creditos: Number(valores.creditos),
      idTipoDeActividad: this.datos.categoriaId(this.categoria),
      idCarrera: this.datos.idCarreraPorNombre(valores.carrera, this.carrerasApi),
    };
    const editando = this.mostrarModalEditar();
    const id = this.actividadEnEdicion;
    const peticion = editando && id !== null
      ? this.datos.actualizarActividad(id, payload)
      : this.datos.crearActividad(payload);

    peticion.subscribe({
      next: () => {
        this.mensajeExito.set(editando ? '¡Actividad Guardada!' : '¡Actividad Creada!');
        this.cerrarModal();
        this.mostrarExito.set(true);
        this.cargarActividades();
      },
      error: (error) => this.mostrarError(error),
    });
  }

  cerrarSesion(): void {
    this.auth.logout();
  }
}
