import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { EncargadoLayoutComponent } from '../../../components/Encargado/encargado-layout/encargado-layout';

function contrasenasCoinciden(control: AbstractControl): ValidationErrors | null {
  const nueva = control.get('nuevaContrasena')?.value;
  const confirmar = control.get('confirmarContrasena')?.value;
  return nueva === confirmar ? null : { noCoinciden: true };
}

@Component({
  imports: [ReactiveFormsModule, EncargadoLayoutComponent],
  selector: 'app-cambiar-contrasena',
  styleUrl: './cambiar-contrasena.css',
  templateUrl: './cambiar-contrasena.html',
})
export class CambiarContrasena {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly location = inject(Location);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  mostrarContrasena = false;
  guardado = false;
  cargando = false;
  error = '';
  mensaje = '';

  readonly passwordForm = this.fb.group(
    {
      contrasenaActual: ['', [Validators.required]],
      nuevaContrasena: ['', [Validators.required, Validators.minLength(8)]],
      confirmarContrasena: ['', [Validators.required]],
    },
    { validators: contrasenasCoinciden },
  );

  get contrasenaActual() {
    return this.passwordForm.controls.contrasenaActual;
  }

  get nuevaContrasena() {
    return this.passwordForm.controls.nuevaContrasena;
  }

  get confirmarContrasena() {
    return this.passwordForm.controls.confirmarContrasena;
  }

  onSubmit(): void {
    this.guardado = false;
    this.error = '';

    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const { contrasenaActual, nuevaContrasena } = this.passwordForm.getRawValue();
    this.cargando = true;
    this.auth
      .cambiarContrasena(contrasenaActual, nuevaContrasena)
      .pipe(finalize(() => (this.cargando = false)))
      .subscribe({
        next: (respuesta) => {
          this.mensaje = respuesta.mensaje;
          this.guardado = true;
          this.passwordForm.reset();
        },
        error: (error: unknown) => (this.error = this.api.mensaje(error)),
      });
  }

  alternarVisibilidad(): void {
    this.mostrarContrasena = !this.mostrarContrasena;
  }

  regresar(): void {
    this.location.back();
  }

  cerrarSesion(): void {
    this.auth.logout();
  }
}
