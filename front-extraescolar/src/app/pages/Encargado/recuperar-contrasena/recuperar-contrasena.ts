import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-recuperar-contrasena',
  styleUrl: './recuperar-contrasena.css',
  templateUrl: './recuperar-contrasena.html',
})
export class RecuperarContrasena {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  cargando = false;
  error = '';
  mensaje = '';
  paso = 1;
  emailRecuperado = '';

  readonly formulario = this.fb.group({
    clave: ['', [Validators.required, Validators.pattern(/^\d+$/)]],
    email: ['', [Validators.required, Validators.email]],
    nuevaContrasena: ['', [Validators.required, Validators.minLength(8)]],
  });

  onSubmit(): void {
    if (this.paso === 1) {
      this.validarClave();
      return;
    }
    this.restablecerContrasena();
  }

  solicitarClave(): void {
    this.error = '';
    this.mensaje = '';

    if (this.formulario.controls.email.invalid) {
      this.formulario.controls.email.markAsTouched();
      this.error = 'Escribe un correo válido para solicitar la clave.';
      return;
    }

    this.cargando = true;
    this.auth
      .recuperarClave(this.formulario.controls.email.value)
      .pipe(finalize(() => (this.cargando = false)))
      .subscribe({
        next: (respuesta) => {
          this.mensaje = respuesta.clave
            ? `Tu clave de recuperación es: ${respuesta.clave}`
            : respuesta.mensaje;
        },
        error: (error: unknown) => (this.error = this.api.mensaje(error)),
      });
  }

  volver(): void {
    this.location.back();
  }

  private validarClave(): void {
    this.error = '';
    this.mensaje = '';

    if (this.formulario.controls.clave.invalid) {
      this.formulario.controls.clave.markAsTouched();
      this.error = 'Escribe la clave numérica que llegó a tu correo.';
      return;
    }

    this.cargando = true;
    this.auth
      .validarClave(this.formulario.controls.clave.value)
      .pipe(finalize(() => (this.cargando = false)))
      .subscribe({
        next: (respuesta) => {
          this.emailRecuperado = respuesta.email;
          this.paso = 2;
        },
        error: (error: unknown) => (this.error = this.api.mensaje(error)),
      });
  }

  private restablecerContrasena(): void {
    this.error = '';

    if (this.formulario.controls.nuevaContrasena.invalid) {
      this.formulario.controls.nuevaContrasena.markAsTouched();
      this.error = 'La contraseña debe tener al menos 8 caracteres.';
      return;
    }

    this.cargando = true;
    this.auth
      .restablecerContrasena(
        this.emailRecuperado,
        this.formulario.controls.nuevaContrasena.value
      )
      .pipe(finalize(() => (this.cargando = false)))
      .subscribe({
        next: (respuesta) => {
          this.mensaje = respuesta.mensaje;
          void this.router.navigate(['/login']);
        },
        error: (error: unknown) => (this.error = this.api.mensaje(error)),
      });
  }
}
