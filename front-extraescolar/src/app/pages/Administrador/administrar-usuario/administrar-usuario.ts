import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdminLayoutComponent } from '../../../components/Administrador/admin-layout/admin-layout';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { DatosService } from '../../../core/datos.service';
import { RolApi, UsuarioApi } from '../../../core/models';

export interface Usuario {
  id: number;
  nombre: string;
  rol: 'Alumno' | 'Encargado' | 'Administrador';
  carrera: string;
  numControl: string;
  correo: string;
  telefono: string;
}

@Component({
  imports: [ReactiveFormsModule, AdminLayoutComponent],
  selector: 'app-administrar-usuario',
  styleUrl: './administrar-usuario.css',
  templateUrl: './administrar-usuario.html',
})
export class AdministrarUsuario implements OnInit {
  private readonly api = inject(ApiService);
  private readonly datos = inject(DatosService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly tamanoPagina = 6;

  readonly formularioBusqueda = new FormGroup({
    busqueda: new FormControl('', { nonNullable: true }),
  });

  readonly usuarios = signal<Usuario[]>([]);
  readonly paginaActual = signal(1);

  readonly opcionesRol: (Usuario['rol'] | 'Todos')[] = ['Todos', 'Alumno', 'Encargado', 'Administrador'];
  readonly filtroRol = signal<Usuario['rol'] | 'Todos'>('Todos');
  readonly terminoBusqueda = signal('');
  readonly panelFiltros = signal(false);
  readonly usuarioEliminar = signal<Usuario | null>(null);
  readonly aviso = signal('');

  readonly usuariosVisibles = computed(() => {
    const texto = this.terminoBusqueda().trim().toLowerCase();
    const rol = this.filtroRol();
    return this.usuarios().filter((usuario) => {
      const coincideRol = rol === 'Todos' || usuario.rol === rol;
      const coincideTexto = !texto || `${usuario.nombre} ${usuario.numControl} ${usuario.correo}`.toLowerCase().includes(texto);
      return coincideRol && coincideTexto;
    });
  });

  readonly paginas = computed<(number | string)[]>(() => {
    const total = Math.max(1, Math.ceil(this.usuariosVisibles().length / this.tamanoPagina));
    if (total <= 5) return Array.from({ length: total }, (_, indice) => indice + 1);
    return [1, 2, '...', total - 1, total];
  });

  ngOnInit(): void {
    this.cargarUsuarios();
  }

  private cargarUsuarios(): void {
    forkJoin([this.api.get<UsuarioApi[]>('usuarios'), this.datos.listarRoles(), this.datos.listarCarreras()]).subscribe({
      next: ([usuarios, roles, carreras]) => {
        const nombresRoles = new Map(roles.map((rol) => [rol.idRol, rol.nombre] as const));
        const nombresCarreras = new Map(carreras.map((carrera) => [carrera.idCarrera, carrera.nombre] as const));
        this.usuarios.set(
          usuarios.map((usuario) => ({
            id: usuario.idUsuario,
            nombre: `${usuario.nombre} ${usuario.apellidoP ?? ''} ${usuario.apellidoM ?? ''}`.trim(),
            rol: this.rolNombre(usuario.idRol, roles, nombresRoles),
            carrera: usuario.idCarrera != null ? nombresCarreras.get(usuario.idCarrera) ?? '-' : '-',
            numControl: usuario.noDeControl || '-',
            correo: usuario.emailInstitucional || usuario.email || '-',
            telefono: usuario.telefono || '-',
          })),
        );
      },
      error: (error) => this.aviso.set(this.api.mensaje(error)),
    });
  }

  private rolNombre(idRol: number, roles: RolApi[], nombres: Map<number, string>): Usuario['rol'] {
    const nombre = nombres.get(idRol) ?? roles.find((rol) => rol.idRol === idRol)?.nombre ?? '';
    if (nombre === 'Alumno' || nombre === 'Encargado' || nombre === 'Administrador') return nombre;
    if (idRol === 1) return 'Alumno';
    if (idRol === 2) return 'Encargado';
    return 'Administrador';
  }

  onSubmit(): void {
    const { busqueda } = this.formularioBusqueda.getRawValue();
    this.terminoBusqueda.set(busqueda ?? '');
  }

  irAPagina(pagina: number | string): void {
    if (typeof pagina !== 'number') return;
    this.paginaActual.set(pagina);
  }

  filtrar(): void {
  }

  agregarUsuario(): void {
    void this.router.navigate(['/administrador', 'registrar-usuario']);
  }

  editarUsuario(usuario: Usuario): void {
    void this.router.navigate(['/administrador', 'editar-usuario', usuario.id]);
  }

  eliminarUsuario(usuario: Usuario): void {
    this.api.delete(`usuarios/${usuario.id}`).subscribe({
      next: () => {
        this.aviso.set(`Usuario ${usuario.nombre} eliminado correctamente.`);
        this.cargarUsuarios();
      },
      error: (error) => this.aviso.set(this.api.mensaje(error)),
    });
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  aplicarBusqueda(): void {
    this.terminoBusqueda.set(this.formularioBusqueda.controls.busqueda.value);
  }

  limpiarBusqueda(): void {
    this.formularioBusqueda.controls.busqueda.setValue('');
    this.terminoBusqueda.set('');
  }

  alternarFiltros(): void {
    this.panelFiltros.update((abierto) => !abierto);
  }

  cambiarRol(rol: Usuario['rol'] | 'Todos'): void {
    this.filtroRol.set(rol);
  }

  limpiarFiltros(): void {
    this.filtroRol.set('Todos');
    this.limpiarBusqueda();
  }

  iniciales(nombre: string): string {
    return nombre.split(' ').slice(0, 2).map((parte) => parte.charAt(0)).join('').toUpperCase();
  }

  pedirEliminacion(usuario: Usuario): void {
    this.usuarioEliminar.set(usuario);
  }

  cancelarEliminacion(): void {
    this.usuarioEliminar.set(null);
  }

  confirmarEliminacion(): void {
    const usuario = this.usuarioEliminar();
    if (!usuario) return;
    this.usuarioEliminar.set(null);
    this.eliminarUsuario(usuario);
  }

  cerrarAviso(): void {
    this.aviso.set('');
  }
}
