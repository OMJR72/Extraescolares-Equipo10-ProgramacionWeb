import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { esInscrito } from '../../../core/constantes';
import { DatosService } from '../../../core/datos.service';
import { UsuarioApi } from '../../../core/models';

interface Aviso {
  autor: string;
  contenido: string;
  fecha: string;
  fechaReal: string;
}

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-foro',
  styleUrl: './foro.css',
  templateUrl: './foro.html',
})
export class Foro {
  private readonly auth = inject(AuthService);
  private readonly datos = inject(DatosService);
  private readonly api = inject(ApiService);

  readonly actividad = signal('Sin actividad');
  readonly avisos = signal<Aviso[]>([]);

  busqueda = '';
  autorSeleccionado = 'Todos';
  orden: 'recientes' | 'antiguos' = 'recientes';
  readonly cargando = signal(true);
  readonly errorCarga = signal('');

  constructor() {
    this.cargar();
  }

  get autores(): string[] {
    return ['Todos', ...Array.from(new Set(this.avisos().map((aviso) => aviso.autor)))];
  }

  get hayFiltros(): boolean {
    return this.busqueda.trim() !== '' || this.autorSeleccionado !== 'Todos';
  }

  get avisosFiltrados(): Aviso[] {
    const texto = this.busqueda.trim().toLowerCase();
    const filtrados = this.avisos().filter((aviso) => {
      const coincideTexto = !texto || aviso.contenido.toLowerCase().includes(texto) || aviso.autor.toLowerCase().includes(texto);
      const coincideAutor = this.autorSeleccionado === 'Todos' || aviso.autor === this.autorSeleccionado;
      return coincideTexto && coincideAutor;
    });

    return [...filtrados].sort((a, b) => {
      const diferencia = this.fecha(b) - this.fecha(a);
      return this.orden === 'recientes' ? diferencia : -diferencia;
    });
  }

  iniciales(autor: string): string {
    return autor
      .split(' ')
      .slice(0, 2)
      .map((parte) => parte.charAt(0))
      .join('')
      .toUpperCase();
  }

  esCoordinacion(autor: string): boolean {
    return autor === 'Coordinación';
  }

  esReciente(aviso: Aviso): boolean {
    const fecha = this.fecha(aviso);
    const fechas = this.avisos().map((item) => this.fecha(item)).filter((item) => !Number.isNaN(item));

    return !Number.isNaN(fecha) && fechas.length > 0 && fecha === Math.max(...fechas);
  }

  limpiarFiltros(): void {
    this.busqueda = '';
    this.autorSeleccionado = 'Todos';
    this.orden = 'recientes';
  }

  private cargar(): void {
    this.cargando.set(true);

    forkJoin([
      this.auth.perfil('alumno'),
      this.datos.listarInscripciones(),
      this.datos.listarMensajes(),
      this.datos.listarUsuarios(),
      this.datos.listarGrupos(),
      this.datos.listarActividades(),
    ])
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ([usuario, inscripciones, mensajes, usuarios, grupos, actividades]) => {
          const inscripcion = inscripciones.find(
            (item) => item.idUsuario === usuario.idUsuario && esInscrito(item.estatus)
          );
          const grupo = grupos.find((item) => item.idGrupo === inscripcion?.idGrupo);

          if (!inscripcion || !grupo) {
            this.errorCarga.set('No tienes una inscripción activa, por lo que aún no hay un foro de grupo.');
            return;
          }

          this.actividad.set(actividades.find((item) => item.idActividad === grupo.idActividad)?.nombre ?? 'Sin actividad');
          this.errorCarga.set('');
          this.avisos.set(mensajes
            .filter((mensaje) => mensaje.idGrupo === grupo.idGrupo)
            .map((mensaje) => ({
              autor: this.nombreCompleto(usuarios.find((item) => item.idUsuario === mensaje.idUsuario)),
              contenido: mensaje.contenido,
              fecha: this.formatearFecha(mensaje.fechaHora),
              fechaReal: mensaje.fechaHora,
            })));

          if (this.autorSeleccionado !== 'Todos' && !this.autores.includes(this.autorSeleccionado)) {
            this.autorSeleccionado = 'Todos';
          }
        },
        error: (error) => {
          this.errorCarga.set(this.api.mensaje(error));
        },
      });
  }

  private nombreCompleto(usuario?: UsuarioApi): string {
    if (!usuario) {
      return 'Coordinación';
    }
    return `${usuario.nombre} ${usuario.apellidoP ?? ''} ${usuario.apellidoM ?? ''}`.trim() || 'Coordinación';
  }

  private formatearFecha(valor: string): string {
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) {
      return valor;
    }
    return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(fecha);
  }

  private fecha(aviso: Aviso): number {
    return new Date(aviso.fechaReal).getTime();
  }
}
