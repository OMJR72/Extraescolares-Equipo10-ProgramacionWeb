import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-cambiar-contrasena',
  styleUrl: './cambiar-contrasena.css',
  templateUrl: './cambiar-contrasena.html',
})
export class CambiarContrasena {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  contrasenaActual = '';
  nuevaContrasena = '';
  confirmarContrasena = '';
  mensaje = '';
  error = '';
  guardando = false;

  guardar(): void {
    if (this.guardando) return;
    this.mensaje = '';
    this.error = '';

    if (!this.contrasenaActual) {
      this.error = 'Ingresa tu contraseña actual.';
      return;
    }

    if (this.nuevaContrasena.length < 6) {
      this.error = 'La contraseña debe tener al menos 6 caracteres.';
      return;
    }

    if (this.nuevaContrasena !== this.confirmarContrasena) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }

    this.guardando = true;
    this.auth
      .cambiarContrasena(this.contrasenaActual, this.nuevaContrasena)
      .pipe(finalize(() => (this.guardando = false)))
      .subscribe({
        next: (respuesta) => {
          this.mensaje = respuesta?.mensaje ?? 'Contraseña actualizada correctamente.';
          this.contrasenaActual = '';
          this.nuevaContrasena = '';
          this.confirmarContrasena = '';
        },
        error: (error) => {
          this.error = this.api.mensaje(error);
        },
      });
  }
}
