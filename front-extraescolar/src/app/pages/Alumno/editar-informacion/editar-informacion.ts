import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-editar-informacion',
  styleUrl: './editar-informacion.css',
  templateUrl: './editar-informacion.html',
})
export class EditarInformacion {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  telefono = '';
  correoAdicional = '';
  mensaje = '';
  guardando = false;
  cargando = true;

  private idUsuario: number | null = null;

  constructor() {
    this.auth
      .perfil('alumno')
      .pipe(finalize(() => (this.cargando = false)))
      .subscribe({
        next: (usuario) => {
          this.idUsuario = usuario.idUsuario;
          this.telefono = usuario.telefono ?? '';
          this.correoAdicional = usuario.email ?? '';
        },
        error: (error) => {
          this.mensaje = this.api.mensaje(error);
        },
      });
  }

  guardar(): void {
    if (this.guardando) {
      return;
    }

    const idUsuario = this.idUsuario ?? this.auth.usuario()?.idUsuario;

    if (!idUsuario) {
      this.mensaje = 'No hay sesión activa.';
      return;
    }

    this.guardando = true;
    this.api
      .patch(`usuarios/${idUsuario}`, { telefono: this.telefono, email: this.correoAdicional })
      .pipe(finalize(() => (this.guardando = false)))
      .subscribe({
        next: (respuesta) => {
          this.mensaje = (respuesta as { mensaje?: string })?.mensaje ?? 'Información actualizada correctamente.';
        },
        error: (error) => {
          this.mensaje = this.api.mensaje(error);
        },
      });
  }
}
