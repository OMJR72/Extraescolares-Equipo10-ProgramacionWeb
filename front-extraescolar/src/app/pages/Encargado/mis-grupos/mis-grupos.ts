import { RouterLink } from '@angular/router';
import { Component, computed, inject, signal } from '@angular/core';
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
  selector: 'app-mis-grupos',
  imports: [EncargadoLayoutComponent, RouterLink],   // <-- agrega RouterLink
  templateUrl: './mis-grupos.html',
  styleUrl: './mis-grupos.css',
})
export class MisGrupos {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly datos = inject(DatosService);
  private readonly api = inject(ApiService);
  private readonly tamanoPagina = 10;

  readonly busqueda = signal('');
  readonly grupos = signal<Grupo[]>([]);
  readonly paginaActual = signal(1);
  readonly cargando = signal(true);
  readonly error = signal('');

  readonly gruposFiltrados = computed(() => {
    const termino = this.busqueda().trim().toLowerCase();
    const lista = this.grupos();
    if (!termino) {
      return lista;
    }
    return lista.filter((grupo) =>
      [grupo.actividad, grupo.periodo, grupo.grupo, grupo.horario, grupo.aula].some((valor) =>
        valor.toLowerCase().includes(termino)
      )
    );
  });

  readonly paginas = computed(() => {
    const total = Math.ceil(this.gruposFiltrados().length / this.tamanoPagina);
    return Array.from({ length: total }, (_, indice) => indice + 1);
  });

  readonly gruposPaginados = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.tamanoPagina;
    return this.gruposFiltrados().slice(inicio, inicio + this.tamanoPagina);
  });

  constructor() {
    this.cargarGrupos();
  }

  alBuscar(texto: string): void {
    this.busqueda.set(texto);
    this.paginaActual.set(1);
  }

  limpiarBusqueda(): void {
    this.busqueda.set('');
    this.paginaActual.set(1);
  }

  irAPagina(pagina: number): void {
    if (pagina < 1 || pagina > Math.max(this.paginas().length, 1)) {
      return;
    }
    this.paginaActual.set(pagina);
  }

  verInfo(grupo: Grupo): void {
    void this.router.navigate(['/encargado/info-grupo'], { queryParams: { id: grupo.id } });
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  private cargarGrupos(): void {
    this.cargando.set(true);
    this.error.set('');

    forkJoin([this.auth.perfil('encargado'), this.datos.grupos()])
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ([usuario, grupos]) => {
          this.grupos.set(
            this.gruposDelEncargado(usuario, grupos).map((vista) => ({
              id: vista.id,
              actividad: vista.actividad,
              periodo: vista.periodo,
              grupo: vista.clave,
              horario: this.formatearHorario(vista),
              aula: 'Por asignar',
            }))
          );
          const ultima = Math.max(this.paginas().length, 1);
          if (this.paginaActual() > ultima) {
            this.paginaActual.set(ultima);
          }
        },
        error: (error: unknown) => {
          this.grupos.set([]);
          this.paginaActual.set(1);
          this.error.set(this.api.mensaje(error));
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
}