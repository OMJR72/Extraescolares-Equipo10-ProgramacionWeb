import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { RolFront } from '../../core/models';

export type RolUsuario = RolFront;

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  readonly roles: { valor: RolUsuario; etiqueta: string }[] = [
    { valor: 'alumno', etiqueta: 'Alumno' },
    { valor: 'encargado', etiqueta: 'Encargado' },
    { valor: 'administrador', etiqueta: 'Administrador' },
  ];

  readonly descripciones: Record<RolUsuario, string> = {
    alumno: 'Mis actividades',
    encargado: 'Gestión del centro',
    administrador: 'Panel general',
  };

  selectedRole: RolUsuario = 'alumno';
  username: string = '';
  password: string = '';
  showPassword: boolean = false;
  cargando = false;
  error = '';

  selectRole(role: RolUsuario) {
    this.selectedRole = role;
    this.error = '';
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  login() {
    this.error = '';
    if (!this.username.trim() || !this.password) {
      this.error = 'Escribe tu correo y tu contraseña.';
      return;
    }
    this.cargando = true;
    this.auth
      .login(this.username.trim(), this.password)
      .pipe(finalize(() => (this.cargando = false)))
      .subscribe({
        next: (usuario) => {
          const rol = this.auth.rol();
          if (rol !== this.selectedRole) {
            this.error = 'Tu usuario no corresponde al perfil seleccionado.';
            this.auth.logout(false);
            return;
          }
          void this.router.navigate(['/', rol, 'inicio']);
        },
        error: (err) => {
          this.error = this.api.mensaje(err);
        },
      });
  }
}
