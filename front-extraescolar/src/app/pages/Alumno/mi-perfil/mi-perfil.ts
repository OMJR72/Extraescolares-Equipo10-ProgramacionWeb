import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { idUsuarioSesion } from '../../../core/constantes';
import { DatosService } from '../../../core/datos.service';
import { CarreraApi, UsuarioApi } from '../../../core/models';

interface Perfil {
  nombre: string;
  telefono: string;
  correo: string;
  correoAdicional: string;
  carrera: string;
}

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-mi-perfil',
  styleUrl: './mi-perfil.css',
  templateUrl: './mi-perfil.html',
})
export class MiPerfil {
  private readonly catalogos = inject(DatosService);
  private readonly api = inject(ApiService);

  readonly perfil = signal<Perfil>({
    nombre: '—',
    telefono: '—',
    correo: '—',
    correoAdicional: '—',
    carrera: '—'
  });

  readonly cargando = signal(true);
  readonly errorCarga = signal('');

  constructor() {
    this.cargar();
  }

  get iniciales(): string {
    return this.perfil()
      .nombre.split(' ')
      .slice(0, 2)
      .map((parte) => parte.charAt(0))
      .join('')
      .toUpperCase();
  }

  get datos(): { etiqueta: string; valor: string; ruta: string }[] {
    const perfil = this.perfil();
    return [
      { etiqueta: 'Nombre', valor: perfil.nombre, ruta: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0' },
      { etiqueta: 'Teléfono', valor: perfil.telefono, ruta: 'M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 6.2 2 2 0 0 1 5.1 4h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L9 11.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2z' },
      { etiqueta: 'Correo', valor: perfil.correo, ruta: 'M4 4h16v16H4zM4 6l8 6 8-6' },
      { etiqueta: 'Correo adicional', valor: perfil.correoAdicional, ruta: 'M4 4h16v16H4zM4 18l6-6M20 18l-6-6' },
      { etiqueta: 'Carrera', valor: perfil.carrera, ruta: 'M3 7h18v13H3zM8 7V4h8v3M3 12h18M8 16h4' }
    ];
  }

  private cargar(): void {
    const id = idUsuarioSesion();
    if (!id) {
      this.errorCarga.set('No hay sesión activa.');
      this.cargando.set(false);
      return;
    }
    forkJoin({
      usuario: this.api.get<UsuarioApi>(`usuarios/${id}`).pipe(
        catchError((error: unknown) => {
          this.errorCarga.set(this.api.mensaje(error));
          return of(null);
        })
      ),
      carreras: this.catalogos.listarCarreras().pipe(
        catchError(() => of<CarreraApi[]>([]))
      ),
    })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe(({ usuario, carreras }) => {
        if (!usuario) return;
        this.perfil.set({
          nombre: `${usuario.nombre} ${usuario.apellidoP ?? ''} ${usuario.apellidoM ?? ''}`.trim() || '—',
          telefono: usuario.telefono || '—',
          correo: usuario.emailInstitucional || usuario.email || '—',
          correoAdicional: usuario.email || '—',
          carrera: carreras.find((carrera) => carrera.idCarrera === usuario.idCarrera)?.nombre ?? '—'
        });
      });
  }
}
