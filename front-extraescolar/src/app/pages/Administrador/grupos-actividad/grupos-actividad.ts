import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { AdminLayoutComponent } from '../../../components/Administrador/admin-layout/admin-layout';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { DatosService } from '../../../core/datos.service';
import { GrupoApi, GrupoVista, HorarioApi, UsuarioApi } from '../../../core/models';

type DiaClave = 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado' | 'domingo';
type ModoModal = 'crear' | 'editar';
type CampoFiltro = 'todos' | 'clave' | 'nivel' | 'encargado' | 'genero' | 'lugar';
interface ValoresHorario {
  dias: Record<DiaClave, boolean>;
  horaInicio: number;
  horaFin: number;
}

interface Grupo {
  id: number;
  clave: string;
  periodo: string;
  nivel: string;
  dias: DiaClave[];
  horaInicio: number;
  horaFin: number;
  encargado: string;
  cupoActual: number;
  cupoMinimo: number;
  cupoMaximo: number;
  genero: string;
  lugar: string;
  requisitos: string;
}

const DIAS: { clave: DiaClave; etiqueta: string; nombre: string }[] = [
  { clave: 'lunes', etiqueta: 'Lunes', nombre: 'lunes' },
  { clave: 'martes', etiqueta: 'Martes', nombre: 'martes' },
  { clave: 'miercoles', etiqueta: 'Miércoles', nombre: 'miércoles' },
  { clave: 'jueves', etiqueta: 'Jueves', nombre: 'jueves' },
  { clave: 'viernes', etiqueta: 'Viernes', nombre: 'viernes' },
  { clave: 'sabado', etiqueta: 'Sábado', nombre: 'sábado' },
  { clave: 'domingo', etiqueta: 'Domingo', nombre: 'domingo' },
];

function validarGrupo(control: AbstractControl): ValidationErrors | null {
  const v = control.value;
  const errores: ValidationErrors = {};

  if (!Object.values(v.dias as Record<string, boolean>).some(Boolean)) {
    errores['sinDias'] = true;
  }
  if (Number(v.horaFin) <= Number(v.horaInicio)) {
    errores['horaInvalida'] = true;
  }
  if (Number(v.cupoMaximo) < Number(v.cupoMinimo)) {
    errores['cupoInvalido'] = true;
  }
  return Object.keys(errores).length ? errores : null;
}

@Component({
  selector: 'app-grupos-actividad',
  standalone: true,
  imports: [ReactiveFormsModule, AdminLayoutComponent],
  templateUrl: './grupos-actividad.html',
  styleUrl: './grupos-actividad.css',
})
export class GruposActividad implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private readonly datos = inject(DatosService);
  private readonly auth = inject(AuthService);

  private readonly encargadosIds = new Map<string, number>();

  private readonly params = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });
  readonly categoria = computed(() => this.params().get('categoria') ?? '');
  readonly actividadId = computed(() => this.params().get('actividadId') ?? '');

  readonly nombreActividad = signal('');

  readonly dias = DIAS;
  readonly niveles = ['Básico', 'Intermedio', 'Avanzado'];
  readonly generos = ['Mixto', 'Femenil', 'Varonil'];
  readonly encargados = signal<string[]>([]);
  readonly opcionesFiltro: { valor: CampoFiltro; etiqueta: string }[] = [
    { valor: 'todos', etiqueta: 'Todos los campos' },
    { valor: 'clave', etiqueta: 'Clave' },
    { valor: 'nivel', etiqueta: 'Nivel' },
    { valor: 'encargado', etiqueta: 'Encargado' },
    { valor: 'genero', etiqueta: 'Género' },
    { valor: 'lugar', etiqueta: 'Lugar' },
  ];

  readonly campoFiltroActual = computed(
    () => this.opcionesFiltro.find((op) => op.valor === this.campoFiltro())?.etiqueta ?? 'Todos los campos'
  );
  readonly hayFiltrosUi = computed(() => Boolean(this.busqueda() || this.campoFiltro() !== 'todos'));

  readonly mostrarModal = signal(false);
  readonly mostrarExito = signal(false);
  readonly mostrarConfirmarEliminar = signal(false);
  readonly mensajeExito = signal('');
  readonly modo = signal<ModoModal>('crear');
  readonly intentoEnvio = signal(false);
  readonly menuFiltro = signal(false);

  readonly grupos = signal<Grupo[]>([]);
  readonly busqueda = signal('');
  readonly campoFiltro = signal<CampoFiltro>('todos');
  readonly seleccionados = signal<ReadonlySet<number>>(new Set());
  readonly paginaActual = signal(1);
  readonly tamanoPagina = 10;

  readonly gruposFiltrados = computed(() => {
    const texto = this.normalizar(this.busqueda().trim());
    if (!texto) return this.grupos();
    const campo = this.campoFiltro();

    return this.grupos().filter((g) => {
      const valores =
        campo === 'todos'
          ? [g.clave, g.nivel, this.formatearHorario(g), g.encargado, `${g.cupoActual}/${g.cupoMaximo}`, g.genero, g.lugar, g.requisitos]
          : [g[campo]];
      return valores.some((v) => this.normalizar(v).includes(texto));
    });
  });

  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.gruposFiltrados().length / this.tamanoPagina)));

  readonly gruposPagina = computed(() => {
    const pagina = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pagina - 1) * this.tamanoPagina;
    return this.gruposFiltrados().slice(inicio, inicio + this.tamanoPagina);
  });

  readonly paginasVisibles = computed(() => {
    const total = this.totalPaginas();
    const actual = Math.min(this.paginaActual(), total);
    let numeros: number[];

    if (total <= 7) {
      numeros = Array.from({ length: total }, (_, i) => i + 1);
    } else {
      numeros = [...new Set([1, 2, actual - 1, actual, actual + 1, total - 1, total])]
        .filter((n) => n >= 1 && n <= total)
        .sort((a, b) => a - b);
    }

    const resultado: { valor: number; puntos: boolean }[] = [];
    let anterior = 0;
    for (const n of numeros) {
      if (n - anterior > 1) resultado.push({ valor: -n, puntos: true });
      resultado.push({ valor: n, puntos: false });
      anterior = n;
    }
    return resultado;
  });

  readonly puedeEditar = computed(() => this.seleccionados().size === 1);
  readonly puedeVer = computed(() => this.seleccionados().size === 1);
  readonly puedeEliminar = computed(() => this.seleccionados().size >= 1);
  readonly seleccionadosResumen = computed(() => {
    const cantidad = this.seleccionados().size;
    if (cantidad === 0) return 'Ningún grupo seleccionado';
    return cantidad === 1
      ? '1 grupo seleccionado'
      : `${cantidad} grupos seleccionados`;
  });

  readonly formulario = this.fb.nonNullable.group(
    {
      clave: ['', [Validators.required, Validators.maxLength(10)]],
      periodo: ['', Validators.required],
      dias: this.fb.nonNullable.group({
        lunes: true,
        martes: true,
        miercoles: true,
        jueves: true,
        viernes: true,
        sabado: true,
        domingo: true,
      }),
      horaInicio: [10, [Validators.required, Validators.min(0), Validators.max(23)]],
      horaFin: [11, [Validators.required, Validators.min(0), Validators.max(23)]],
      nivel: [''],
      encargado: ['', Validators.required],
      cupoMinimo: [10, [Validators.required, Validators.min(1)]],
      cupoMaximo: [36, [Validators.required, Validators.min(1)]],
      genero: ['Mixto', Validators.required],
      lugar: ['', Validators.required],
      requisitos: [''],
    },
    { validators: validarGrupo },
  );

  ngOnInit(): void {
    this.cargarDatos();
  }

  private cargarDatos(): void {
    forkJoin([this.datos.grupos(), this.datos.listarEncargados()]).subscribe({
      next: ([grupos, encargados]) => {
        const idActividad = Number(this.actividadId());
        const gruposActividad = grupos.filter((grupo) => grupo.idActividad === idActividad);
        this.grupos.set(gruposActividad.map((grupo) => this.mapearGrupo(grupo)));
        this.nombreActividad.set(gruposActividad[0]?.actividad ?? '');

        this.encargadosIds.clear();
        for (const usuario of encargados) {
          this.encargadosIds.set(this.nombreUsuario(usuario), usuario.idUsuario);
        }
        this.encargados.set([...this.encargadosIds.keys()]);
        this.seleccionados.set(new Set());
      },
      error: (error) => this.mostrarError(error),
    });
  }

  private mapearGrupo(grupo: GrupoVista): Grupo {
    const dias = [...new Set(grupo.horarios.map((horario) => this.diaClave(horario.dia)))]
      .filter((dia): dia is DiaClave => dia !== null);
    return {
      id: grupo.id,
      clave: grupo.clave,
      periodo: grupo.periodo,
      nivel: grupo.nivel,
      dias,
      horaInicio: this.horaNumero(grupo.horaInicio),
      horaFin: this.horaNumero(grupo.horaFin),
      encargado: grupo.encargado,
      cupoActual: grupo.cupoActual,
      cupoMinimo: grupo.cupoMinimo,
      cupoMaximo: grupo.cupoMaximo,
      genero: this.generoValor(grupo.genero),
      lugar: grupo.lugar,
      requisitos: grupo.requisitos.join(', '),
    };
  }

  private nombreUsuario(usuario: UsuarioApi): string {
    return `${usuario.nombre} ${usuario.apellidoP ?? ''} ${usuario.apellidoM ?? ''}`.trim();
  }

  private diaClave(dia: string): DiaClave | null {
    const texto = this.normalizar(dia).trim();
    if (!texto) return null;
    const encontrado = DIAS.find(
      (item) => this.normalizar(item.nombre) === texto || this.normalizar(item.nombre).startsWith(texto.slice(0, 3)),
    );
    return encontrado?.clave ?? null;
  }

  private horaNumero(valor: string): number {
    const hora = Number(String(valor).split(':')[0]);
    return Number.isFinite(hora) ? hora : 0;
  }

  private generoValor(genero: string): string {
    const texto = this.normalizar(genero);
    if (texto.includes('fem')) return 'Femenil';
    if (texto.includes('mas') || texto.includes('var')) return 'Varonil';
    return 'Mixto';
  }

  private mostrarError(error: unknown): void {
    this.mensajeExito.set(this.api.mensaje(error));
    this.mostrarExito.set(true);
  }

  onBuscar(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
    this.paginaActual.set(1);
    this.seleccionados.set(new Set());
  }

  alternarMenuFiltro(): void {
    this.menuFiltro.update((v) => !v);
  }

  elegirCampoFiltro(campo: CampoFiltro): void {
    this.campoFiltro.set(campo);
    this.menuFiltro.set(false);
    this.paginaActual.set(1);
    this.seleccionados.set(new Set());
  }

  limpiarFiltrosUi(): void {
    this.busqueda.set('');
    this.campoFiltro.set('todos');
    this.menuFiltro.set(false);
    this.paginaActual.set(1);
    this.seleccionados.set(new Set());
  }

  irAPagina(pagina: number): void {
    this.paginaActual.set(pagina);
  }

  estaSeleccionado(id: number): boolean {
    return this.seleccionados().has(id);
  }

  alternarSeleccion(id: number): void {
    this.seleccionados.update((actual) => {
      const nuevo = new Set(actual);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });
  }

  formatearHorario(g: Grupo): string {
    const indices = g.dias.map((d) => DIAS.findIndex((x) => x.clave === d)).sort((a, b) => a - b);
    if (!indices.length) return 'Sin horario';
    const consecutivos = indices.every((n, i) => i === 0 || n === indices[i - 1] + 1);
    let texto: string;

    if (indices.length >= 3 && consecutivos) {
      texto = `${DIAS[indices[0]].nombre}-${DIAS[indices[indices.length - 1]].nombre}`;
    } else {
      texto = indices.map((i) => DIAS[i].nombre).join(', ');
    }
    return `${texto} ${this.hora(g.horaInicio)} - ${this.hora(g.horaFin)}`;
  }

  porcentajeCupo(grupo: Grupo): number {
    return grupo.cupoMaximo > 0
      ? Math.min(100, Math.round((grupo.cupoActual / grupo.cupoMaximo) * 100))
      : 0;
  }

  claseCupo(grupo: Grupo): string {
    const porcentaje = this.porcentajeCupo(grupo);
    if (porcentaje >= 85) return 'cupo--alto';
    if (porcentaje >= 60) return 'cupo--medio';
    return 'cupo--bajo';
  }

  private hora(n: number): string {
    return `${String(n).padStart(2, '0')}:00`;
  }

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  ajustar(campo: 'horaInicio' | 'horaFin' | 'cupoMinimo' | 'cupoMaximo', delta: number, min: number, max: number): void {
    const control = this.formulario.controls[campo];
    const valor = Math.min(max, Math.max(min, Number(control.value || 0) + delta));
    control.setValue(valor);
    control.markAsDirty();
  }

  invalido(nombre: 'clave' | 'periodo' | 'encargado' | 'lugar'): boolean {
    const c = this.formulario.controls[nombre];
    return c.invalid && (c.touched || this.intentoEnvio());
  }

  abrirCrear(): void {
    this.modo.set('crear');
    this.formulario.reset({
      clave: '',
      periodo: '',
      dias: { lunes: true, martes: true, miercoles: true, jueves: true, viernes: true, sabado: true, domingo: true },
      horaInicio: 10,
      horaFin: 11,
      nivel: '',
      encargado: '',
      cupoMinimo: 10,
      cupoMaximo: 36,
      genero: 'Mixto',
      lugar: '',
      requisitos: '',
    });
    this.intentoEnvio.set(false);
    this.mostrarModal.set(true);
  }

  abrirEditar(): void {
    const grupo = this.grupoSeleccionado();
    if (!grupo) return;

    this.modo.set('editar');
    this.formulario.reset({
      clave: grupo.clave,
      periodo: grupo.periodo,
      dias: {
        lunes: grupo.dias.includes('lunes'),
        martes: grupo.dias.includes('martes'),
        miercoles: grupo.dias.includes('miercoles'),
        jueves: grupo.dias.includes('jueves'),
        viernes: grupo.dias.includes('viernes'),
        sabado: grupo.dias.includes('sabado'),
        domingo: grupo.dias.includes('domingo'),
      },
      horaInicio: grupo.horaInicio,
      horaFin: grupo.horaFin,
      nivel: grupo.nivel,
      encargado: grupo.encargado,
      cupoMinimo: grupo.cupoMinimo,
      cupoMaximo: grupo.cupoMaximo,
      genero: grupo.genero,
      lugar: grupo.lugar,
      requisitos: grupo.requisitos,
    });
    this.intentoEnvio.set(false);
    this.mostrarModal.set(true);
  }

  cerrarModal(): void {
    this.mostrarModal.set(false);
  }

  onSubmit(): void {
    this.intentoEnvio.set(true);
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const v = this.formulario.getRawValue();
    const idUsuario = this.encargadosIds.get(v.encargado);
    if (!idUsuario) {
      this.mensajeExito.set('Selecciona un encargado válido.');
      this.mostrarExito.set(true);
      return;
    }

    const payload = {
      clave: v.clave.trim(),
      periodo: v.periodo.trim(),
      cupoMaximo: Number(v.cupoMaximo),
      cupoMinimo: Number(v.cupoMinimo),
      genero: v.genero,
      idActividad: Number(this.actividadId()),
      idUsuario,
    };
    const editando = this.modo() === 'editar';
    const grupo = this.grupoSeleccionado();
    if (editando && !grupo) return;

    const peticion = editando && grupo
      ? this.datos.actualizarGrupo(grupo.id, payload).pipe(map(() => grupo.id))
      : this.datos.crearGrupo(payload).pipe(map((creado: GrupoApi) => creado.idGrupo));

    peticion
      .pipe(
        switchMap((idGrupo) =>
          this.sincronizarHorarios(idGrupo, v).pipe(
            switchMap(() => this.datos.guardarRequisitosGrupo(idGrupo, v.requisitos))
          )
        )
      )
      .subscribe({
        next: () => {
          this.mensajeExito.set(editando ? 'El grupo se modificó correctamente' : 'El grupo se creó correctamente');
          this.mostrarExito.set(true);
          this.cerrarModal();
          this.cargarDatos();
        },
        error: (error) => this.mostrarError(error),
      });
  }

  pedirConfirmacionEliminar(): void {
    if (this.puedeEliminar()) this.mostrarConfirmarEliminar.set(true);
  }

  cerrarConfirmarEliminar(): void {
    this.mostrarConfirmarEliminar.set(false);
  }

  confirmarEliminar(): void {
    const ids = [...this.seleccionados()];
    const cantidad = ids.length;
    if (!cantidad) return;

    forkJoin(ids.map((id) => this.datos.eliminarGrupo(id))).subscribe({
      next: () => {
        this.seleccionados.set(new Set());
        this.mostrarConfirmarEliminar.set(false);
        this.mensajeExito.set(cantidad === 1 ? 'El grupo se eliminó correctamente' : 'Los grupos se eliminaron correctamente');
        this.mostrarExito.set(true);
        this.cargarDatos();
      },
      error: (error) => {
        this.mostrarConfirmarEliminar.set(false);
        this.mostrarError(error);
      },
    });
  }

  cerrarExito(): void {
    this.mostrarExito.set(false);
  }

  verGrupo(): void {
    const grupo = this.grupoSeleccionado();
    if (!grupo) return;
    this.router.navigate(['/administrador/actividades', this.categoria(), this.actividadId(), 'grupos', grupo.id]);
  }

  volver(): void {
    void this.router.navigate(['/administrador', `actividades-${this.categoria()}`]);
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  private sincronizarHorarios(idGrupo: number, valores: ValoresHorario): Observable<unknown> {
    const inicio = `${String(Number(valores.horaInicio)).padStart(2, '0')}:00:00`;
    const fin = `${String(Number(valores.horaFin)).padStart(2, '0')}:00:00`;
    const dias = DIAS.filter((dia) => valores.dias[dia.clave]).map((dia) => dia.nombre);

    return this.api.get<HorarioApi[]>('horarios').pipe(
      map((horarios) => horarios.filter((horario) => horario.idGrupo === idGrupo)),
      switchMap((horarios) =>
        horarios.length
          ? forkJoin(horarios.map((horario) => this.api.delete(`horarios/${horario.idHorario}`)))
          : of([])
      ),
      switchMap(() =>
        dias.length
          ? forkJoin(dias.map((dia) => this.api.post('horarios', { dia, horaInicio: inicio, horaFin: fin, idGrupo })))
          : of([])
      )
    );
  }

  private grupoSeleccionado(): Grupo | undefined {
    if (this.seleccionados().size !== 1) return undefined;
    const [id] = this.seleccionados();
    return this.grupos().find((g) => g.id === id);
  }

  @HostListener('document:keydown.escape')
  alPresionarEsc(): void {
    if (this.mostrarExito()) this.cerrarExito();
    else if (this.mostrarConfirmarEliminar()) this.cerrarConfirmarEliminar();
    else if (this.mostrarModal()) this.cerrarModal();
    else if (this.menuFiltro()) this.menuFiltro.set(false);
  }
}
