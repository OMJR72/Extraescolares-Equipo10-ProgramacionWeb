import { Component } from '@angular/core';
import { CLAVE_COLAPSO_SIDEBAR_ENCARGADO, SidebarEncargadoComponent } from '../sidebar/sidebar';

@Component({
  selector: 'app-encargado-layout',
  standalone: true,
  imports: [SidebarEncargadoComponent],
  templateUrl: './encargado-layout.html',
  styleUrl: './encargado-layout.css'
})
export class EncargadoLayoutComponent {

  sidebarColapsado = false;

  constructor() {
    try {
      this.sidebarColapsado = localStorage.getItem(CLAVE_COLAPSO_SIDEBAR_ENCARGADO) === 'true';
    } catch {
      this.sidebarColapsado = false;
    }
  }

  alCambiarColapso(colapsado: boolean): void {
    this.sidebarColapsado = colapsado;
  }
}
