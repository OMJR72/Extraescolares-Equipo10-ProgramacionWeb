import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { EncargadoLayoutComponent } from '../../../components/Encargado/encargado-layout/encargado-layout';

interface Guia {
  titulo: string;
  texto: string;
  ruta: string;
}

interface Acceso {
  etiqueta: string;
  detalle: string;
  ruta: string;
  icono: string;
  tono: string;
}

@Component({
  imports: [RouterLink, EncargadoLayoutComponent],
  selector: 'app-bienvenido',
  styleUrl: './bienvenido.css',
  templateUrl: './bienvenido.html',
})
export class Bienvenido {
  private readonly auth = inject(AuthService);

  readonly guias: Guia[] = [
    {
      titulo: '¿Qué son las actividades complementarias?',
      texto: 'Son espacios formativos que complementan tu trabajo académico y fortalecen tus habilidades fuera del aula.',
      ruta: 'M4 5h11l5 5v9H4zM15 5v5h5M8 14h8M8 17h5',
    },
    {
      titulo: 'Objetivo',
      texto: 'Acompañar a los estudiantes en cada actividad, mantener sus grupos organizados y compartir novedades oportunas.',
      ruta: 'M12 3l2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6L3.4 9.3l6-.9z',
    },
    {
      titulo: '¿Cómo me registro?',
      texto: 'Revisa tus grupos asignados, consulta el detalle de cada uno y publica avisos en el foro de tu actividad.',
      ruta: 'M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4M9 3h12v12M9 12l11-9',
    },
  ];

  readonly accesos: Acceso[] = [
    {
      etiqueta: 'Mis grupos',
      detalle: 'Consulta tus grupos y su lista de estudiantes.',
      ruta: '/encargado/mis-grupos',
      icono: 'M4 5h16v14H4zM8 5V3h8v2M4 10h16M8 14h8',
      tono: 'info',
    },
    {
      etiqueta: 'Foro',
      detalle: 'Publica avisos y mantén informada a tu comunidad.',
      ruta: '/encargado/foro',
      icono: 'M4 4h16v12H8l-4 4zM8 9h8M8 12h5',
      tono: 'success',
    },
    {
      etiqueta: 'Mi perfil',
      detalle: 'Actualiza tus datos y la seguridad de tu cuenta.',
      ruta: '/encargado/mi-perfil',
      icono: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
      tono: 'warning',
    },
  ];

  cerrarSesion(): void {
    this.auth.logout();
  }
}
