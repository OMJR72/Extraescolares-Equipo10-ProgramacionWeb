import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';   // <-- agrega ChangeDetectorRef
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, timeout } from 'rxjs/operators';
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
  private readonly cdr = inject(ChangeDetectorRef);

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
  readonly cargando = signal(false);
  readonly error = signal('');

  selectRole(role: RolUsuario) {
    this.selectedRole = role;
    this.error.set('');
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  login() {
    this.error.set('');
    if (!this.username.trim() || !this.password) {
      this.error.set('Escribe tu correo y tu contraseña.');
      return;
    }
    this.cargando.set(true);

    this.auth
      .login(this.username.trim(), this.password, this.selectedRole)
      .pipe(
        timeout(60000),
        finalize(() => {
          this.cargando.set(false);
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {
          const rol = this.auth.rol();
          void this.router.navigate(['/', rol, 'inicio']);
        },
        error: (err) => {
          this.error.set(this.api.mensaje(err));
          this.cdr.detectChanges();
        },
      });
  }
}