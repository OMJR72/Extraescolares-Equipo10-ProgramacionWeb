import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CLAVE_COLAPSO_SIDEBAR, SidebarComponent } from '../sidebar/sidebar';

@Component({
  selector: 'app-alumno-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent],
  templateUrl: './alumno-layout.html',
  styleUrl: './alumno-layout.css'
})
export class AlumnoLayoutComponent {

  sidebarColapsado = false;

  constructor() {
    try {
      this.sidebarColapsado = localStorage.getItem(CLAVE_COLAPSO_SIDEBAR) === 'true';
    } catch {
      this.sidebarColapsado = false;
    }
  }

  alCambiarColapso(colapsado: boolean): void {
    this.sidebarColapsado = colapsado;
  }
}
