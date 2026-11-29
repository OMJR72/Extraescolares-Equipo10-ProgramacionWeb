import { Component } from '@angular/core';
import { CLAVE_COLAPSO_SIDEBAR_ADMIN, SidebarAdminComponent } from '../sidebar/sidebar';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [SidebarAdminComponent],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.css'
})
export class AdminLayoutComponent {

  sidebarColapsado = false;

  constructor() {
    try {
      this.sidebarColapsado = localStorage.getItem(CLAVE_COLAPSO_SIDEBAR_ADMIN) === 'true';
    } catch {
      this.sidebarColapsado = false;
    }
  }

  alCambiarColapso(colapsado: boolean): void {
    this.sidebarColapsado = colapsado;
  }
}
