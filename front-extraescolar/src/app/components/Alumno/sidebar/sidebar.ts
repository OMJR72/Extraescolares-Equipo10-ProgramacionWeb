import { CommonModule } from '@angular/common';
import { Component, EventEmitter, inject, OnInit, Output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/auth.service';

export const CLAVE_COLAPSO_SIDEBAR = 'alumno-sidebar-colapsado';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css'
})
export class SidebarComponent implements OnInit {

  colapsado = false;
  menuMovilAbierto = false;

  @Output() colapsadoChange = new EventEmitter<boolean>();

  private readonly auth = inject(AuthService);

  constructor() {
    try {
      this.colapsado = localStorage.getItem(CLAVE_COLAPSO_SIDEBAR) === 'true';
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
      localStorage.setItem(CLAVE_COLAPSO_SIDEBAR, String(this.colapsado));
    } catch {
      this.colapsado = false;
    }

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
