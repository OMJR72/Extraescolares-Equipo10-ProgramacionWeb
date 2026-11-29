import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { DatosService } from '../../../core/datos.service';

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
  private readonly auth = inject(AuthService);
  private readonly catalogos = inject(DatosService);
  private readonly api = inject(ApiService);

  perfil: Perfil = {
    nombre: '—',
    telefono: '—',
    correo: '—',
    correoAdicional: '—',
    carrera: '—'
  };

  cargando = true;
  errorCarga = '';

  constructor() {
    this.cargar();
  }

  get iniciales(): string {
    return this.perfil.nombre
      .split(' ')
      .slice(0, 2)
      .map((parte) => parte.charAt(0))
      .join('')
      .toUpperCase();
  }

  get datos(): { etiqueta: string; valor: string; ruta: string }[] {
    return [
      { etiqueta: 'Nombre', valor: this.perfil.nombre, ruta: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0' },
      { etiqueta: 'Teléfono', valor: this.perfil.telefono, ruta: 'M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 6.2 2 2 0 0 1 5.1 4h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L9 11.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2z' },
      { etiqueta: 'Correo', valor: this.perfil.correo, ruta: 'M4 4h16v16H4zM4 6l8 6 8-6' },
      { etiqueta: 'Correo adicional', valor: this.perfil.correoAdicional, ruta: 'M4 4h16v16H4zM4 18l6-6M20 18l-6-6' },
      { etiqueta: 'Carrera', valor: this.perfil.carrera, ruta: 'M3 7h18v13H3zM8 7V4h8v3M3 12h18M8 16h4' }
    ];
  }

  private cargar(): void {
    forkJoin([this.auth.perfil('alumno'), this.catalogos.listarCarreras()])
      .pipe(finalize(() => (this.cargando = false)))
      .subscribe({
        next: ([usuario, carreras]) => {
          this.perfil = {
            nombre: `${usuario.nombre} ${usuario.apellidoP ?? ''} ${usuario.apellidoM ?? ''}`.trim() || '—',
            telefono: usuario.telefono || '—',
            correo: usuario.emailInstitucional || usuario.email || '—',
            correoAdicional: usuario.email || '—',
            carrera: carreras.find((carrera) => carrera.idCarrera === usuario.idCarrera)?.nombre ?? '—'
          };
        },
        error: (error) => {
          this.errorCarga = this.api.mensaje(error);
        },
      });
  }
}
