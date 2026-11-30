import { CommonModule } from '@angular/common';
import { Component, HostListener, inject, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin, Observable, switchMap } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { ESTATUS, esInscrito, esInscripcionVigente } from '../../../core/constantes';
import { DatosService } from '../../../core/datos.service';
import { HorarioApi, InscripcionApi, UsuarioApi } from '../../../core/models';

type EstadoActividad = 'Inscribirme' | 'Inscrito' | 'Lleno';
type FiltroEstado = '' | EstadoActividad;
type TipoToast = 'exito' | 'info' | 'error';

interface ActividadItem {
  idActividad: number;
  idGrupo: number;
  idInscripcion: number | null;
  actividad: string;
  creditos: number;
  carrera: string;
  encargado: string;
  cupos: string;
  horario: string;
  estado: EstadoActividad;
}

interface Aviso {
  id: number;
  mensaje: string;
  tipo: TipoToast;
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const DIAS_NORMALIZADOS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-actividades',
  styleUrl: './actividades.css',
  templateUrl: './actividades.html',
})
export class Actividades implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly datos = inject(DatosService);
  private readonly api = inject(ApiService);

  pageSize = 5;

  searchTerm = '';
  currentPage = 1;
  readonly actividadPendiente = signal<ActividadItem | null>(null);

  filtroCarrera = '';
  filtroEstado: FiltroEstado = '';
  filtroDia = '';
  ordenColumna: keyof ActividadItem | '' = '';
  ordenAscendente = true;
  readonly cargando = signal(false);
  readonly cancelacionPendiente = signal<ActividadItem | null>(null);
  readonly modalCerrando = signal(false);
  readonly toasts = signal<Aviso[]>([]);

  readonly diasSemana = DIAS.slice(1);
  readonly opcionesEstado: { valor: FiltroEstado; etiqueta: string }[] = [
    { valor: '', etiqueta: 'Todos' },
    { valor: 'Inscribirme', etiqueta: 'Disponible' },
    { valor: 'Inscrito', etiqueta: 'Inscrito' },
    { valor: 'Lleno', etiqueta: 'Lleno' },
  ];

  private idUsuario: number | null = null;
  private siguienteAviso = 1;
  private timersAviso = new Set<ReturnType<typeof setTimeout>>();

  readonly actividades = signal<ActividadItem[]>([]);

  constructor() {
    this.cargar();
  }

  get carreras(): string[] {
    return Array.from(new Set(this.actividades().map((item) => item.carrera)));
  }

  get hayFiltrosActivos(): boolean {
    return Boolean(this.searchTerm || this.filtroCarrera || this.filtroEstado || this.filtroDia);
  }

  get filteredActividades(): ActividadItem[] {
    const term = this.searchTerm.trim().toLowerCase();

    const filtradas = this.actividades().filter((item) => {
      const coincideTexto = !term || [item.actividad, item.carrera, item.encargado, item.horario].some((value) =>
        value.toLowerCase().includes(term)
      );
      const esGeneral = item.carrera === 'Todas' || item.carrera === 'Ninguna';
      const coincideCarrera = !this.filtroCarrera || item.carrera === this.filtroCarrera || esGeneral;
      const coincideEstado = !this.filtroEstado || item.estado === this.filtroEstado;
      const coincideDia = !this.filtroDia || item.horario.startsWith(this.filtroDia);

      return coincideTexto && coincideCarrera && coincideEstado && coincideDia;
    });

    if (!this.ordenColumna) {
      return filtradas;
    }

    return [...filtradas].sort((a, b) => this.comparar(a, b));
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredActividades.length / this.pageSize));
  }

  get pagedActividades(): ActividadItem[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredActividades.slice(start, start + this.pageSize);
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index + 1);
  }

  get paginasVisibles(): (number | '…')[] {
    const total = this.totalPages;

    if (total <= 7) {
      return Array.from({ length: total }, (_, index) => index + 1);
    }

    const relevantes = new Set<number>([1, total, this.currentPage - 1, this.currentPage, this.currentPage + 1]);

    if (this.currentPage <= 3) {
      [2, 3, 4].forEach((pagina) => relevantes.add(pagina));
    }

    if (this.currentPage >= total - 2) {
      [total - 3, total - 2, total - 1].forEach((pagina) => relevantes.add(pagina));
    }

    const ordenadas = [...relevantes].filter((pagina) => pagina >= 1 && pagina <= total).sort((a, b) => a - b);
    const resultado: (number | '…')[] = [];

    ordenadas.forEach((pagina, indice) => {
      if (indice > 0 && pagina - ordenadas[indice - 1] > 1) {
        resultado.push('…');
      }
      resultado.push(pagina);
    });

    return resultado;
  }

  get actividadInscrita(): ActividadItem | null {
    return this.actividades().find((item) => item.estado === 'Inscrito') ?? null;
  }

  onSearchChange(): void {
    this.currentPage = 1;
  }

  alFiltrar(): void {
    this.currentPage = 1;
  }

  limpiarBusqueda(): void {
    this.searchTerm = '';
    this.onSearchChange();
  }

  limpiarFiltros(): void {
    this.searchTerm = '';
    this.filtroCarrera = '';
    this.filtroEstado = '';
    this.filtroDia = '';
    this.onSearchChange();
  }

  cambiarPageSize(valor: number): void {
    this.pageSize = Number(valor);
    this.currentPage = 1;
  }

  ordenar(columna: keyof ActividadItem): void {
    if (this.ordenColumna === columna) {
      this.ordenAscendente = !this.ordenAscendente;
    } else {
      this.ordenColumna = columna;
      this.ordenAscendente = true;
    }

    this.currentPage = 1;
  }

  indicadorOrden(columna: keyof ActividadItem): string {
    if (this.ordenColumna !== columna) {
      return '↕';
    }
    return this.ordenAscendente ? '↑' : '↓';
  }

  estadoClass(estado: EstadoActividad): string {
    if (estado === 'Inscrito') {
      return 'estado-inscrito';
    }

    if (estado === 'Lleno') {
      return 'estado-lleno';
    }

    return 'estado-inscribir';
  }

  porcentajeCupos(cupos: string): number {
    const [ocupados, total] = cupos.split('/').map(Number);
    return total > 0 ? Math.min(100, Math.round((ocupados / total) * 100)) : 0;
  }

  claseCupos(cupos: string): string {
    const porcentaje = this.porcentajeCupos(cupos);
    if (porcentaje >= 85) {
      return 'ui-progress--alto';
    }
    if (porcentaje >= 60) {
      return 'ui-progress--medio';
    }
    return 'ui-progress--bajo';
  }

  resaltar(texto: string): string {
    const seguro = this.escaparHtml(texto);
    const termino = this.searchTerm.trim();

    if (!termino) {
      return seguro;
    }

    const patron = termino.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return seguro.replace(new RegExp(`(${patron})`, 'gi'), '<mark>$1</mark>');
  }

  inscribir(actividad: ActividadItem): void {
    if (actividad.estado !== 'Inscribirme') {
      return;
    }

    const inscrita = this.actividadInscrita;

    if (!inscrita || inscrita === actividad) {
      this.ejecutar(this.nuevaInscripcion(actividad), `Te has inscrito en ${actividad.actividad}.`);
      return;
    }

    this.actividadPendiente.set(actividad);
    this.prepararModal();
  }

  cancelarInscripcion(actividad: ActividadItem): void {
    if (actividad.estado !== 'Inscrito') {
      return;
    }

    this.cancelacionPendiente.set(actividad);
    this.prepararModal();
  }

  cancelarCambio(): void {
    if (!this.actividadPendiente() || this.modalCerrando()) {
      return;
    }

    this.cerrarModal(() => {
      this.actividadPendiente.set(null);
    });
  }

  confirmarCambio(): void {
    const pendiente = this.actividadPendiente();

    if (!pendiente || this.modalCerrando()) {
      return;
    }

    const inscrita = this.actividadInscrita;
    const mensaje = `Ahora estás inscrito en ${pendiente.actividad}.`;

    if (inscrita?.idInscripcion != null) {
      this.ejecutar(
        this.datos.darDeBajaInscripcion(inscrita.idInscripcion).pipe(switchMap(() => this.nuevaInscripcion(pendiente))),
        mensaje
      );
      return;
    }

    this.ejecutar(this.nuevaInscripcion(pendiente), mensaje);
  }

  cancelarCancelacion(): void {
    if (!this.cancelacionPendiente() || this.modalCerrando()) {
      return;
    }

    this.cerrarModal(() => {
      this.cancelacionPendiente.set(null);
    });
  }

  confirmarCancelacion(): void {
    const cancelada = this.cancelacionPendiente();

    if (!cancelada || this.modalCerrando()) {
      return;
    }

    if (cancelada.idInscripcion == null) {
      this.cerrarModal(() => {
        this.cancelacionPendiente.set(null);
      });
      return;
    }

    this.ejecutar(
      this.datos.darDeBajaInscripcion(cancelada.idInscripcion),
      `Cancelaste tu inscripción en ${cancelada.actividad}.`,
      'info'
    );
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    this.cancelarCambio();
    this.cancelarCancelacion();
  }

  @HostListener('document:keydown', ['$event'])
  mantenerFocoEnModal(event: KeyboardEvent): void {
    if (event.key !== 'Tab' || (!this.actividadPendiente() && !this.cancelacionPendiente())) {
      return;
    }

    const modal = document.querySelector<HTMLElement>('.modal[role="dialog"]');

    if (!modal) {
      return;
    }

    const enfocables = Array.from(
      modal.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, a[href], [tabindex]:not([tabindex="-1"])')
    );

    if (!enfocables.length) {
      return;
    }

    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];

    if (event.shiftKey && document.activeElement === primero) {
      event.preventDefault();
      ultimo.focus();
    } else if (!event.shiftKey && document.activeElement === ultimo) {
      event.preventDefault();
      primero.focus();
    } else if (!modal.contains(document.activeElement)) {
      event.preventDefault();
      primero.focus();
    }
  }

  irAPagina(page: number): void {
    if (page < 1 || page > this.totalPages || page === this.currentPage) {
      return;
    }

    this.currentPage = page;
  }

  mostrarAviso(mensaje: string, tipo: TipoToast = 'exito'): void {
    const id = this.siguienteAviso++;
    this.toasts.update((avisos) => [...avisos, { id, mensaje, tipo }]);

    const timer = setTimeout(() => {
      this.cerrarAviso(id);
      this.timersAviso.delete(timer);
    }, 4000);

    this.timersAviso.add(timer);
  }

  cerrarAviso(id: number): void {
    this.toasts.update((avisos) => avisos.filter((aviso) => aviso.id !== id));
  }

  ngOnDestroy(): void {
    this.timersAviso.forEach((timer) => clearTimeout(timer));
    this.timersAviso.clear();
  }

  private cargar(): void {
    this.cargando.set(true);

    forkJoin([
      this.auth.perfil('alumno'),
      this.datos.actividades(),
      this.datos.grupos(),
      this.datos.listarInscripciones(),
      this.datos.listarUsuarios(),
      this.datos.listarHorarios(),
    ])
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ([usuario, actividades, grupos, inscripciones, usuarios, horarios]) => {
          this.idUsuario = usuario.idUsuario;
          this.actividades.set(grupos.map((grupo) => {
            const actividad = actividades.find((item) => item.id === grupo.idActividad);
            const inscripcionesGrupo = inscripciones.filter(
              (item) => item.idGrupo === grupo.id && esInscripcionVigente(item.estatus)
            );
            const inscripcionUsuario = inscripcionesGrupo.find(
              (item) => item.idUsuario === usuario.idUsuario && esInscrito(item.estatus)
            );
            const encargado = usuarios.find((item) => item.idUsuario === grupo.idUsuario);
            const cupoActual = inscripcionesGrupo.length;
            const cupoMaximo = grupo.cupoMaximo;
            const estado: EstadoActividad = inscripcionUsuario
              ? 'Inscrito'
              : cupoActual >= cupoMaximo
                ? 'Lleno'
                : 'Inscribirme';

            return {
              idActividad: grupo.idActividad,
              idGrupo: grupo.id,
              idInscripcion: inscripcionUsuario?.idInscripcion ?? null,
              actividad: actividad?.nombre ?? 'Sin actividad',
              creditos: actividad?.creditos ?? 0,
              carrera: actividad?.carrera ?? 'Ninguna',
              encargado: this.nombreCompleto(encargado),
              cupos: `${cupoActual}/${cupoMaximo}`,
              horario: this.textoHorario(horarios.filter((item) => item.idGrupo === grupo.id)),
              estado,
            };
          }));

          if (this.currentPage > this.totalPages) {
            this.currentPage = this.totalPages;
          }
        },
        error: (error) => {
          this.actividades.set([]);
          this.mostrarAviso(this.api.mensaje(error), 'error');
        },
      });
  }

  private nuevaInscripcion(actividad: ActividadItem): Observable<InscripcionApi> {
    const idUsuario = this.idUsuario ?? this.auth.usuario()?.idUsuario;
    if (!idUsuario) {
      return new Observable<InscripcionApi>((suscriptor) => suscriptor.error(new Error('No hay sesión activa.')));
    }

    return this.datos.crearInscripcion({
      estatus: ESTATUS.INSCRITO,
      idGrupo: actividad.idGrupo,
    });
  }

  private ejecutar(operacion: Observable<unknown>, mensaje: string, tipo: TipoToast = 'exito'): void {
    operacion
      .pipe(
        finalize(() => {
          this.cerrarModal(() => {
            this.actividadPendiente.set(null);
            this.cancelacionPendiente.set(null);
          });
          this.cargar();
        })
      )
      .subscribe({
        next: () => this.mostrarAviso(mensaje, tipo),
        error: (error) => this.mostrarAviso(this.api.mensaje(error), 'error'),
      });
  }

  private nombreCompleto(usuario?: UsuarioApi): string {
    if (!usuario) {
      return 'Sin asignar';
    }
    return `${usuario.nombre} ${usuario.apellidoP ?? ''} ${usuario.apellidoM ?? ''}`.trim();
  }

  private textoHorario(horarios: HorarioApi[]): string {
    if (!horarios.length) {
      return 'Por asignar';
    }

    return horarios
      .map((horario) => `${this.nombreDia(horario.dia)} ${this.hora(horario.horaInicio)} - ${this.hora(horario.horaFin)}`)
      .join(' · ');
  }

  private nombreDia(dia: string): string {
    const indice = DIAS_NORMALIZADOS.indexOf(
      dia.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    );
    return indice >= 0 ? DIAS[indice] : dia;
  }

  private hora(valor: string): string {
    return valor.slice(0, 5);
  }

  private comparar(a: ActividadItem, b: ActividadItem): number {
    const valorA = this.valorOrden(a, this.ordenColumna as keyof ActividadItem);
    const valorB = this.valorOrden(b, this.ordenColumna as keyof ActividadItem);
    const resultado =
      typeof valorA === 'number' && typeof valorB === 'number'
        ? valorA - valorB
        : String(valorA).localeCompare(String(valorB), 'es');

    return this.ordenAscendente ? resultado : -resultado;
  }

  private valorOrden(item: ActividadItem, columna: keyof ActividadItem): string | number {
    if (columna === 'cupos') {
      return Number(item.cupos.split('/')[0]);
    }
    return item[columna] ?? '';
  }

  private escaparHtml(valor: string): string {
    const entidades: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return valor.replace(/[&<>"']/g, (caracter) => entidades[caracter]);
  }

  private prepararModal(): void {
    setTimeout(() => {
      document.querySelector<HTMLButtonElement>('.modal .seguro')?.focus();
    });
  }

  private cerrarModal(alTerminar: () => void): void {
    this.modalCerrando.set(true);
    setTimeout(() => {
      alTerminar();
      this.modalCerrando.set(false);
    }, 160);
  }
}
