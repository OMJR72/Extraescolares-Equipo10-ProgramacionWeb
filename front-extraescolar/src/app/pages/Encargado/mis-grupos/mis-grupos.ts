import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { DatosService } from '../../../core/datos.service';
import { GrupoVista, UsuarioApi } from '../../../core/models';
import { EncargadoLayoutComponent } from '../../../components/Encargado/encargado-layout/encargado-layout';

interface Grupo {
  id: number;
  actividad: string;
  periodo: string;
  grupo: string;
  horario: string;
  aula: string;
}

@Component({
  imports: [FormsModule, EncargadoLayoutComponent],
  selector: 'app-mis-grupos',
  styleUrl: './mis-grupos.css',
  templateUrl: './mis-grupos.html',
})
export class MisGrupos {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly datos = inject(DatosService);
  private readonly api = inject(ApiService);
  private readonly tamanoPagina = 10;

  busqueda = '';

  grupos: Grupo[] = [];
  paginas: number[] = [];
  paginaActual = 1;
  cargando = true;
  error = '';

  constructor() {
    this.cargarGrupos();
  }

  get gruposFiltrados(): Grupo[] {
    const termino = this.busqueda.trim().toLowerCase();
    if (!termino) {
      return this.grupos;
    }
    return this.grupos.filter((grupo) =>
      [grupo.actividad, grupo.periodo, grupo.grupo, grupo.horario, grupo.aula].some((valor) =>
        valor.toLowerCase().includes(termino)
      )
    );
  }

  get gruposPaginados(): Grupo[] {
    const inicio = (this.paginaActual - 1) * this.tamanoPagina;
    return this.gruposFiltrados.slice(inicio, inicio + this.tamanoPagina);
  }

  alBuscar(): void {
    this.paginaActual = 1;
  }

  limpiarBusqueda(): void {
    this.busqueda = '';
    this.paginaActual = 1;
  }

  irAPagina(pagina: number): void {
    if (pagina < 1 || pagina > Math.max(this.paginas.length, 1)) {
      return;
    }
    this.paginaActual = pagina;
  }

  verInfo(grupo: Grupo): void {
    void this.router.navigate(['/encargado/info-grupo'], { queryParams: { id: grupo.id } });
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  private cargarGrupos(): void {
    this.cargando = true;
    this.error = '';

    forkJoin([this.auth.perfil('encargado'), this.datos.grupos()])
      .pipe(finalize(() => (this.cargando = false)))
      .subscribe({
        next: ([usuario, grupos]) => {
          this.grupos = this.gruposDelEncargado(usuario, grupos).map((vista) => ({
            id: vista.id,
            actividad: vista.actividad,
            periodo: vista.periodo,
            grupo: vista.clave,
            horario: this.formatearHorario(vista),
            aula: 'Por asignar',
          }));
          this.actualizarPaginas();
          if (this.paginaActual > Math.max(this.paginas.length, 1)) {
            this.paginaActual = Math.max(this.paginas.length, 1);
          }
        },
        error: (error: unknown) => {
          this.grupos = [];
          this.paginas = [];
          this.paginaActual = 1;
          this.error = this.api.mensaje(error);
        },
      });
  }

  private gruposDelEncargado(usuario: UsuarioApi, grupos: GrupoVista[]): GrupoVista[] {
    return grupos.filter((grupo) => grupo.idUsuario === usuario.idUsuario);
  }

  private formatearHorario(grupo: GrupoVista): string {
    const dias = grupo.dias?.length ? grupo.dias.join(', ') : '';
    const horas =
      grupo.horaInicio && grupo.horaFin
        ? `${grupo.horaInicio}-${grupo.horaFin}`
        : grupo.horaInicio || grupo.horaFin || '';
    return [dias, horas].filter(Boolean).join(' ');
  }

  private actualizarPaginas(): void {
    const total = Math.ceil(this.grupos.length / this.tamanoPagina);
    this.paginas = Array.from({ length: total }, (_, indice) => indice + 1);
  }
}
