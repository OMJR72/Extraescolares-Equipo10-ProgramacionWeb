import { NgTemplateOutlet } from '@angular/common';
import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdminLayoutComponent } from '../../../components/Administrador/admin-layout/admin-layout';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { DatosService } from '../../../core/datos.service';
import { CarreraApi, InscripcionApi, UsuarioApi } from '../../../core/models';

type Campo = 'todos' | 'nombre' | 'numeroControl' | 'carrera';
type ModalActivo = 'encargado' | null;
type ModoTabla = 'quitar' | 'asignar';

interface Persona {
  id: number;
  nombre: string;
  numeroControl: string;
  telefono: string;
  email: string;
  carrera?: string;
}

interface Confirmacion {
  tipo: 'encargado';
  persona: Persona;
}

export class ListaPaginada {
  readonly tamanoPagina = 5;
  readonly campos: { valor: Campo; etiqueta: string }[] = [
    { valor: 'todos', etiqueta: 'Todos los campos' },
    { valor: 'nombre', etiqueta: 'Nombre' },
    { valor: 'numeroControl', etiqueta: 'N. de control' },
    { valor: 'carrera', etiqueta: 'Carrera' },
  ];

  busqueda = signal('');
  campo = signal<Campo>('todos');
  pagina = signal(1);
  menuAbierto = signal(false);

  private readonly origen: () => Persona[];

  constructor(origen: () => Persona[]) {
    this.origen = origen;
  }

  filtrados = computed(() => {
    const texto = this.normalizar(this.busqueda().trim());
    const lista = this.origen();
    if (!texto) return lista;
    const campo = this.campo();
    return lista.filter((p) => {
      const valores =
        campo === 'todos'
          ? [p.nombre, p.numeroControl, p.telefono, p.email, p.carrera ?? '']
          : [String(p[campo] ?? '')];
      return valores.some((v) => this.normalizar(v).includes(texto));
    });
  });

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtrados().length / this.tamanoPagina)));
  paginaActual = computed(() => Math.min(this.pagina(), this.totalPaginas()));

  visibles = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.tamanoPagina;
    return this.filtrados().slice(inicio, inicio + this.tamanoPagina);
  });

  paginas = computed<(number | '…')[]>(() => {
    const total = this.totalPaginas();
    const actual = this.paginaActual();
    const base = [1, 2, actual - 1, actual, actual + 1, total - 1, total]
      .filter((n) => n >= 1 && n <= total);
    const unicas = [...new Set(base)].sort((a, b) => a - b);
    const resultado: (number | '…')[] = [];
    unicas.forEach((n, i) => {
      if (i > 0 && n - unicas[i - 1] > 1) resultado.push('…');
      resultado.push(n);
    });
    return resultado;
  });

  buscar(texto: string): void {
    this.busqueda.set(texto);
    this.pagina.set(1);
  }

  elegirCampo(campo: Campo): void {
    this.campo.set(campo);
    this.menuAbierto.set(false);
    this.pagina.set(1);
  }

  irA(n: number | '…'): void {
    if (typeof n === 'number') this.pagina.set(n);
  }

  reiniciar(): void {
    this.busqueda.set('');
    this.campo.set('todos');
    this.pagina.set(1);
    this.menuAbierto.set(false);
  }
}

@Component({
  selector: 'app-informacion-grupo',
  standalone: true,
  imports: [NgTemplateOutlet, AdminLayoutComponent],
  templateUrl: './informacion-grupo.html',
  styleUrl: './informacion-grupo.css',
})
export class InformacionGrupo implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly datos = inject(DatosService);
  private readonly auth = inject(AuthService);

  private inscripciones: InscripcionApi[] = [];

  readonly categoria = this.route.snapshot.paramMap.get('categoria') ?? '';
  readonly actividadId = this.route.snapshot.paramMap.get('actividadId') ?? '';
  readonly grupoId = this.route.snapshot.paramMap.get('grupoId') ?? '';

  grupo = signal({ clave: '', periodo: '', actividad: '' });
  estudiantes = signal<Persona[]>([]);
  encargado = signal<Persona | null>(null);

  private readonly catalogoEncargados = signal<Persona[]>([]);

  encargadosDisponibles = computed(() => {
    const actual = this.encargado()?.id;
    return this.catalogoEncargados().filter((e) => e.id !== actual);
  });

  listaEstudiantes = new ListaPaginada(() => this.estudiantes());
  listaEncargados = new ListaPaginada(() => this.encargadosDisponibles());

  modalActivo = signal<ModalActivo>(null);
  confirmacion = signal<Confirmacion | null>(null);
  mostrarExito = signal(false);
  mensajeExito = signal('');

  ngOnInit(): void {
    this.cargarGrupo();
  }

  private cargarGrupo(): void {
    forkJoin([
      this.datos.grupos(),
      this.datos.listarInscripciones(),
      this.datos.listarUsuarios(),
      this.datos.listarEncargados(),
      this.datos.listarCarreras(),
    ]).subscribe({
      next: ([grupos, inscripciones, usuarios, encargados, carreras]) => {
        const idGrupo = Number(this.grupoId);
        const grupo = grupos.find((item) => item.id === idGrupo);
        if (!grupo) {
          this.mensajeExito.set('No se encontró el grupo solicitado.');
          this.mostrarExito.set(true);
          return;
        }

        this.grupo.set({ clave: grupo.clave, periodo: grupo.periodo, actividad: grupo.actividad });
        this.inscripciones = inscripciones.filter((inscripcion) => inscripcion.idGrupo === idGrupo);
        const idsInscritos = new Set(this.inscripciones.map((inscripcion) => inscripcion.idUsuario));
        this.estudiantes.set(
          usuarios.filter((usuario) => idsInscritos.has(usuario.idUsuario)).map((usuario) => this.mapearPersona(usuario, carreras)),
        );

        const encargado = encargados.find((usuario) => usuario.idUsuario === grupo.idUsuario);
        this.encargado.set(encargado ? this.mapearPersona(encargado, carreras) : null);
        this.catalogoEncargados.set(encargados.map((usuario) => this.mapearPersona(usuario, carreras)));
      },
      error: (error) => {
        this.mensajeExito.set(this.api.mensaje(error));
        this.mostrarExito.set(true);
      },
    });
  }

  private mapearPersona(usuario: UsuarioApi, carreras: CarreraApi[]): Persona {
    return {
      id: usuario.idUsuario,
      nombre: `${usuario.nombre} ${usuario.apellidoP ?? ''} ${usuario.apellidoM ?? ''}`.trim(),
      numeroControl: usuario.noDeControl ?? '-',
      telefono: usuario.telefono ?? '-',
      email: usuario.emailInstitucional || usuario.email || '-',
      carrera: this.datos.nombreCarrera(usuario.idCarrera ?? null, carreras) ?? undefined,
    };
  }

  etiquetaCampo(lista: ListaPaginada): string {
    return lista.campos.find((campo) => campo.valor === lista.campo())?.etiqueta ?? 'Todos los campos';
  }

  volver(): void {
    this.router.navigate(['/administrador/actividades', this.categoria, this.actividadId, 'grupos']);
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  abrirModal(modal: Exclude<ModalActivo, null>): void {
    this.listaEncargados.reiniciar();
    this.modalActivo.set(modal);
  }

  cerrarModal(): void {
    this.modalActivo.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.confirmacion()) this.confirmacion.set(null);
    else if (this.mostrarExito()) this.aceptarExito();
    else if (this.modalActivo()) this.cerrarModal();
  }

  accionFila(modo: ModoTabla, persona: Persona): void {
    if (modo === 'asignar') this.asignarEncargado(persona);
  }

  quitarEncargado(): void {
    const actual = this.encargado();
    if (actual) this.confirmacion.set({ tipo: 'encargado', persona: actual });
  }

  asignarEncargado(encargado: Persona): void {
    this.api.patch(`grupos/${this.grupoId}`, {
      periodo: this.grupo().periodo,
      idUsuario: encargado.id,
    }).subscribe({
      next: () => {
        this.modalActivo.set(null);
        this.notificarExito('El encargado fue asignado correctamente.');
        this.cargarGrupo();
      },
      error: (error) => {
        this.modalActivo.set(null);
        this.mensajeExito.set(this.api.mensaje(error));
        this.mostrarExito.set(true);
      },
    });
  }

  confirmarQuitar(): void {
    const c = this.confirmacion();
    if (!c) return;

    this.api.patch(`grupos/${this.grupoId}`, {
      periodo: this.grupo().periodo,
      idUsuario: null,
    }).subscribe({
      next: () => {
        this.confirmacion.set(null);
        this.notificarExito('El encargado fue retirado del grupo.');
        this.cargarGrupo();
      },
      error: (error) => {
        this.confirmacion.set(null);
        this.mensajeExito.set(this.api.mensaje(error));
        this.mostrarExito.set(true);
      },
    });
  }

  private notificarExito(mensaje: string): void {
    this.mensajeExito.set(mensaje);
    this.mostrarExito.set(true);
  }

  aceptarExito(): void {
    this.mostrarExito.set(false);
  }
}
