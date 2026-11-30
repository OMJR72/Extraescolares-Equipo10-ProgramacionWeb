import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { DatosService } from '../../../core/datos.service';
import { CarreraApi, UsuarioApi } from '../../../core/models';
import { EncargadoLayoutComponent } from '../../../components/Encargado/encargado-layout/encargado-layout';

const CARRERAS: Record<number, string> = {
  1: 'Ingenieria Civil',
  2: 'Ingenieria Electrica',
  3: 'Ingenieria Quimica',
  4: 'Ingenieria en Sistemas Computacionales',
};

@Component({
  imports: [ReactiveFormsModule, RouterLink, EncargadoLayoutComponent],
  selector: 'app-mi-perfil',
  styleUrl: './mi-perfil.css',
  templateUrl: './mi-perfil.html',
})
export class MiPerfil {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly datos = inject(DatosService);
  private readonly api = inject(ApiService);

  readonly editando = signal(false);
  readonly fotoUrl = signal<string | null>(null);
  readonly fotoDataUrl = signal<string | null>(null);
  readonly guardado = signal(false);
  readonly error = signal('');
  readonly mensajeFoto = signal('');
  readonly cargando = signal(true);
  readonly guardandoFoto = signal(false);

  private usuario: UsuarioApi | null = null;
  private carreras: CarreraApi[] = [];

  readonly perfilForm = this.fb.group({
    nombre: ['', [Validators.required]],
    telefono: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
    correo: ['', [Validators.required, Validators.email]],
    correoAdicional: ['', [Validators.email]],
    departamento: ['', [Validators.required]],
  });

  constructor() {
    this.perfilForm.disable();

    forkJoin([this.auth.perfil('encargado'), this.datos.listarCarreras()])
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ([usuario, carreras]) => {
          this.usuario = usuario;
          this.carreras = carreras;
          this.perfilForm.patchValue({
            nombre: [usuario.nombre, usuario.apellidoP, usuario.apellidoM].filter(Boolean).join(' '),
            telefono: usuario.telefono ?? '',
            correo: usuario.emailInstitucional ?? '',
            correoAdicional: usuario.email ?? '',
            departamento: this.nombreCarrera(usuario.idCarrera, carreras),
          });
          this.fotoUrl.set(usuario.foto ?? null);
        },
        error: (error: unknown) => this.error.set(this.api.mensaje(error)),
      });
  }

  activarEdicion(): void {
    this.editando.set(true);
    this.guardado.set(false);
    this.error.set('');
    this.perfilForm.enable();
  }

  cancelarEdicion(): void {
    this.editando.set(false);
    this.guardado.set(false);
    this.error.set('');
    this.perfilForm.disable();
  }

  onSubmit(): void {
    if (this.perfilForm.invalid) {
      this.perfilForm.markAllAsTouched();
      return;
    }

    if (!this.usuario) {
      this.error.set('No hay una sesión activa para actualizar el perfil.');
      return;
    }

    const datos = this.perfilForm.getRawValue();
    const idCarrera = this.idCarrera(datos.departamento);
    this.error.set('');
    this.api
      .patch(`usuarios/${this.usuario.idUsuario}`, {
        telefono: datos.telefono,
        emailInstitucional: datos.correo,
        email: datos.correoAdicional,
        idCarrera,
      })
      .subscribe({
        next: () => {
          this.auth.usuario.update((usuario) =>
            usuario
              ? {
                  ...usuario,
                  telefono: datos.telefono,
                  emailInstitucional: datos.correo,
                  email: datos.correoAdicional,
                  idCarrera,
                }
              : usuario
          );
          this.editando.set(false);
          this.guardado.set(true);
          this.perfilForm.disable();
        },
        error: (error: unknown) => this.error.set(this.api.mensaje(error)),
      });
  }

  onFotoSeleccionada(event: Event): void {
    const archivo = (event.target as HTMLInputElement).files?.[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = () => {
      const resultado = lector.result as string;
      this.fotoDataUrl.set(resultado);
      this.fotoUrl.set(resultado);
      this.mensajeFoto.set('');
      this.error.set('');
    };
    lector.readAsDataURL(archivo);
  }

  guardarFoto(): void {
    const foto = this.fotoDataUrl();
    if (!foto || this.guardandoFoto()) return;

    this.guardandoFoto.set(true);
    this.error.set('');
    this.auth
      .subirFoto(foto)
      .pipe(finalize(() => this.guardandoFoto.set(false)))
      .subscribe({
        next: (respuesta) => this.mensajeFoto.set(respuesta.mensaje),
        error: (error: unknown) => this.error.set(this.api.mensaje(error)),
      });
  }

  cambiarContrasena(): void {
    void this.router.navigate(['/encargado/cambiar-contrasena']);
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  private nombreCarrera(id: number | null | undefined, carreras: CarreraApi[]): string {
    return carreras.find((carrera) => carrera.idCarrera === id)?.nombre ?? (id ? CARRERAS[id] ?? '' : '');
  }

  private idCarrera(nombre: string): number | null {
    const encontrada = this.carreras.find((carrera) => carrera.nombre === nombre);
    if (encontrada) {
      return encontrada.idCarrera;
    }
    const entrada = Object.entries(CARRERAS).find(([, valor]) => valor === nombre);
    return entrada ? Number(entrada[0]) : null;
  }
}