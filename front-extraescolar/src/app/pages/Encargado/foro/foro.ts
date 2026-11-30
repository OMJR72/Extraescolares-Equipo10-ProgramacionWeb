import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { DatosService } from '../../../core/datos.service';
import { GrupoVista, UsuarioApi } from '../../../core/models';
import { EncargadoLayoutComponent } from '../../../components/Encargado/encargado-layout/encargado-layout';
import { ActivatedRoute } from '@angular/router';

interface Aviso {
  id: number;
  autor: string;
  mensaje: string;
  fechaHora: string;
  imagenAdjunta?: boolean;
}

@Component({
  imports: [FormsModule, RouterLink, EncargadoLayoutComponent],
  selector: 'app-foro',
  styleUrl: './foro.css',
  templateUrl: './foro.html',
})
export class Foro {
  private readonly auth = inject(AuthService);
  private readonly datos = inject(DatosService);
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  readonly idGrupo = Number(this.route.snapshot.paramMap.get('idGrupo'));
  grupoActual: GrupoVista | null = null;

  mostrarModal = false;
  mostrarExito = false;
  mensajeExito = '';

  nuevoMensaje = '';
  imagenSeleccionada = false;
  busqueda = '';

  avisos: Aviso[] = [];
  grupos: GrupoVista[] = [];
  cargando = true;
  error = '';

  private encargado: UsuarioApi | null = null;

  constructor() {
    this.cargarAvisos();
  }

  get avisosFiltrados(): Aviso[] {
    const termino = this.busqueda.trim().toLowerCase();
    if (!termino) {
      return this.avisos;
    }
    return this.avisos.filter((aviso) =>
      [aviso.autor, aviso.mensaje, aviso.fechaHora].some((valor) => valor.toLowerCase().includes(termino))
    );
  }

  abrirModal(): void {
    this.nuevoMensaje = '';
    this.imagenSeleccionada = false;
    this.error = '';
    this.mostrarModal = true;
  }

  cerrarModal(): void {
    this.mostrarModal = false;
  }

  toggleImagen(): void {
    this.imagenSeleccionada = !this.imagenSeleccionada;
  }

  insertarEmoji(emoji: string): void {
    this.nuevoMensaje = `${this.nuevoMensaje}${emoji}`.trimStart();
  }

  enviarAviso(): void {
    this.error = '';
    const contenido = this.nuevoMensaje.trim();
    if (!contenido) {
      return;
    }

    if (!this.encargado || !this.grupoActual) {
      this.error = 'No tienes acceso a este grupo.';
      return;
    }

    this.datos
      .crearMensaje({ contenido, idUsuario: this.encargado.idUsuario, idGrupo: this.grupoActual.id })
      .subscribe({
        next: () => {
          this.mostrarModal = false;
          this.nuevoMensaje = '';
          this.imagenSeleccionada = false;
          this.busqueda = '';
          this.cargarAvisos();
          this.mensajeExito = 'El aviso se ha publicado correctamente en el foro.';
          this.mostrarExito = true;
        },
        error: (error: unknown) => (this.error = this.api.mensaje(error)),
      });
  }
  cerrarExito(): void {
    this.mostrarExito = false;
  }

  eliminarAviso(id: number): void {
    this.error = '';
    this.datos.eliminarMensaje(id).subscribe({
      next: () => {
        this.cargarAvisos();
        this.mensajeExito = 'El aviso se ha eliminado correctamente.';
        this.mostrarExito = true;
      },
      error: (error: unknown) => (this.error = this.api.mensaje(error)),
    });
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  private cargarAvisos(): void {
  this.cargando = true;
  this.error = '';

  forkJoin([
    this.auth.perfil('encargado'),
    this.datos.grupos(),
    this.datos.listarMensajes(),
    this.datos.listarUsuarios(),
  ])
    .pipe(finalize(() => (this.cargando = false)))
    .subscribe({
      next: ([usuario, grupos, mensajes, usuarios]) => {
        this.encargado = usuario;
        this.grupos = grupos.filter((grupo) => grupo.idUsuario === usuario.idUsuario);
        this.grupoActual = this.grupos.find((g) => g.id === this.idGrupo) ?? null;

        if (!this.grupoActual) {
          this.avisos = [];
          this.error = 'No tienes acceso a este grupo.';
          return;
        }

        this.avisos = mensajes
          .filter((mensaje) => mensaje.idGrupo === this.idGrupo)
          .sort(
            (a, b) =>
              new Date(b.fechaHora.replace(' ', 'T')).getTime() -
              new Date(a.fechaHora.replace(' ', 'T')).getTime()
          )
          .map((mensaje) => ({
            id: mensaje.idMensaje,
            autor: this.nombreAutor(mensaje.idUsuario, usuarios),
            mensaje: mensaje.contenido,
            fechaHora: this.formatearFecha(mensaje.fechaHora),
            imagenAdjunta: false,
          }));
      },
      error: (error: unknown) => {
        this.avisos = [];
        this.grupos = [];
        this.grupoActual = null;
        this.encargado = null;
        this.error = this.api.mensaje(error);
      },
    });
  }

  private nombreAutor(idUsuario: number, usuarios: UsuarioApi[]): string {
    const autor = usuarios.find((usuario) => usuario.idUsuario === idUsuario);
    return autor
      ? [autor.nombre, autor.apellidoP, autor.apellidoM].filter(Boolean).join(' ')
      : 'Usuario desconocido';
  }

  private formatearFecha(fechaHora: string): string {
    const fecha = new Date(fechaHora.replace(' ', 'T'));
    if (Number.isNaN(fecha.getTime())) {
      return fechaHora;
    }
    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const anio = String(fecha.getFullYear()).slice(-2);
    const horas = String(fecha.getHours()).padStart(2, '0');
    const minutos = String(fecha.getMinutes()).padStart(2, '0');
    return `${dia}/${mes}/${anio} ${horas}:${minutos}`;
  }
}
