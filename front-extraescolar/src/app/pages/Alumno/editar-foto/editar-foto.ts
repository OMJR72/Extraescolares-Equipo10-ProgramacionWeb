import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  imports: [CommonModule],
  selector: 'app-editar-foto',
  styleUrl: './editar-foto.css',
  templateUrl: './editar-foto.html',
})
export class EditarFoto {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  preview: string | null = null;
  nombreArchivo = '';
  mensaje = '';
  guardando = false;
  cargando = true;

  constructor() {
    this.auth
      .perfil('alumno')
      .pipe(finalize(() => (this.cargando = false)))
      .subscribe({
        next: (usuario) => {
          if (usuario.foto) this.preview = usuario.foto;
        },
        error: (error) => {
          this.mensaje = this.api.mensaje(error);
        },
      });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];

    if (!archivo) {
      return;
    }

    if (!archivo.type.startsWith('image/')) {
      this.mensaje = 'Selecciona un archivo de imagen válido.';
      return;
    }

    this.nombreArchivo = archivo.name;

    const lector = new FileReader();
    lector.onload = () => {
      this.preview = typeof lector.result === 'string' ? lector.result : null;
      this.mensaje = 'Vista previa lista.';
    };
    lector.readAsDataURL(archivo);
  }

  guardar(): void {
    if (!this.preview) {
      this.mensaje = 'Selecciona una imagen antes de guardar.';
      return;
    }

    if (this.guardando) {
      return;
    }

    this.guardando = true;
    try {
      this.auth
        .subirFoto(this.preview)
        .pipe(finalize(() => (this.guardando = false)))
        .subscribe({
          next: (respuesta) => {
            this.mensaje = respuesta?.mensaje ?? 'Foto actualizada correctamente.';
          },
          error: (error) => {
            this.mensaje = this.api.mensaje(error);
          },
        });
    } catch (error) {
      this.guardando = false;
      this.mensaje = this.api.mensaje(error);
    }
  }
}
