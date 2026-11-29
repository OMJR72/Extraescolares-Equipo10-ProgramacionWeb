import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { UsuarioApi } from '../../../core/models';
import { EncargadoLayoutComponent } from '../../../components/Encargado/encargado-layout/encargado-layout';

@Component({
  imports: [ReactiveFormsModule, EncargadoLayoutComponent],
  selector: 'app-editar-informacion',
  styleUrl: './editar-informacion.css',
  templateUrl: './editar-informacion.html',
})
export class EditarInformacion {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly location = inject(Location);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  guardado = false;
  error = '';
  cargando = true;

  private usuario: UsuarioApi | null = null;

  readonly infoForm = this.fb.group({
    telefono: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
    correoAdicional: ['', [Validators.required, Validators.email]],
  });

  get telefono() {
    return this.infoForm.controls.telefono;
  }

  get correoAdicional() {
    return this.infoForm.controls.correoAdicional;
  }

  constructor() {
    this.auth
      .perfil('encargado')
      .pipe(finalize(() => (this.cargando = false)))
      .subscribe({
        next: (usuario) => {
          this.usuario = usuario;
          this.infoForm.patchValue({
            telefono: usuario.telefono ?? '',
            correoAdicional: usuario.email ?? '',
          });
        },
        error: (error: unknown) => (this.error = this.api.mensaje(error)),
      });
  }

  onSubmit(): void {
    if (this.infoForm.invalid) {
      this.infoForm.markAllAsTouched();
      return;
    }

    if (!this.usuario) {
      this.error = 'No hay una sesión activa para actualizar la información.';
      return;
    }

    const datos = this.infoForm.getRawValue();
    this.error = '';
    this.api
      .patch(`usuarios/${this.usuario.idUsuario}`, {
        telefono: datos.telefono,
        email: datos.correoAdicional,
      })
      .subscribe({
        next: () => {
          this.auth.usuario.update((usuario) =>
            usuario ? { ...usuario, telefono: datos.telefono, email: datos.correoAdicional } : usuario
          );
          this.guardado = true;
        },
        error: (error: unknown) => (this.error = this.api.mensaje(error)),
      });
  }

  regresar(): void {
    this.location.back();
  }

  cerrarSesion(): void {
    this.auth.logout();
  }
}
