import { CommonModule } from '@angular/common';
import { Component, EventEmitter, inject, OnInit, Output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/auth.service';

export const CLAVE_COLAPSO_SIDEBAR_ADMIN = 'admin-sidebar-colapsado';

interface Enlace {
  ruta: string;
  etiqueta: string;
  icono: string;
}

@Component({
  selector: 'app-sidebar-admin',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
  host: {
    '[class.colapsado]': 'colapsado'
  }
})
export class SidebarAdminComponent implements OnInit {

  @Output() colapsadoChange = new EventEmitter<boolean>();

  colapsado = false;
  menuMovilAbierto = false;

  private readonly auth = inject(AuthService);

  readonly flecha = 'M15 18l-6-6 6-6';

  readonly enlaces: Enlace[] = [
    { ruta: '/administrador/inicio', etiqueta: 'Inicio', icono: 'M3 11.2 12 3l9 8.2V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
    { ruta: '/administrador/administrar-usuario', etiqueta: 'Usuarios', icono: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8' },
    { ruta: '/administrador/administrar-actividades', etiqueta: 'Actividades', icono: 'M4 5h16v14H4zM8 5V3h8v2M4 10h16M8 14h8' }
  ];

  constructor() {
    try {
      this.colapsado = localStorage.getItem(CLAVE_COLAPSO_SIDEBAR_ADMIN) === 'true';
    } catch {
      this.colapsado = false;
    }
  }

  ngOnInit(): void {
    this.colapsadoChange.emit(this.colapsado);
  }

  alternarColapso(): void {
    this.colapsado = !this.colapsado;
    try {
      localStorage.setItem(CLAVE_COLAPSO_SIDEBAR_ADMIN, String(this.colapsado));
    } catch {}
    this.colapsadoChange.emit(this.colapsado);
  }

  abrirMenuMovil(): void {
    this.menuMovilAbierto = true;
  }

  cerrarMenuMovil(): void {
    this.menuMovilAbierto = false;
  }

  cerrarSesion(): void {
    this.auth.logout();
  }
}
