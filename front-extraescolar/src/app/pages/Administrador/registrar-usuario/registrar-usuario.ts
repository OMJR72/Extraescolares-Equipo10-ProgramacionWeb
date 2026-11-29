import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminLayoutComponent } from '../../../components/Administrador/admin-layout/admin-layout';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { DatosService } from '../../../core/datos.service';
import { CarreraApi } from '../../../core/models';

export type Cargo = 'Alumno' | 'Encargado' | 'Administrador';

@Component({
  imports: [ReactiveFormsModule, RouterLink, AdminLayoutComponent],
  selector: 'app-registrar-usuario',
  styleUrl: './registrar-usuario.css',
  templateUrl: './registrar-usuario.html',
})
export class RegistrarUsuario implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly api = inject(ApiService);
  private readonly datos = inject(DatosService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private carrerasApi: CarreraApi[] = [];

  readonly cargos: Cargo[] = ['Alumno', 'Encargado', 'Administrador'];
  readonly carreras: string[] = ['Ninguna'];

  readonly formulario = new FormGroup({
    cargo: new FormControl<Cargo>('Alumno', { nonNullable: true, validators: [Validators.required] }),
    nombres: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    apellidoPaterno: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    apellidoMaterno: new FormControl('', { nonNullable: true }),
    genero: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    numeroControl: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    carrera: new FormControl('Ninguna', { nonNullable: true }),
    correoInstitucional: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    correoOpcional: new FormControl('', { nonNullable: true, validators: [Validators.email] }),
    numeroTelefonico: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{10}$/)],
    }),
    contrasena: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(6)],
    }),
  });

  readonly verContrasena = signal(false);
  readonly aviso = signal<{ texto: string; error: boolean } | null>(null);

  constructor() {
    this.formulario.controls.cargo.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cargo) => this.ajustarCamposPorCargo(cargo));
    this.ajustarCamposPorCargo(this.formulario.controls.cargo.value);
  }

  ngOnInit(): void {
    this.datos.listarCarreras().subscribe({
      next: (carreras) => {
        this.carrerasApi = carreras;
        this.carreras.length = 0;
        this.carreras.push('Ninguna', ...carreras.map((carrera) => carrera.nombre));
      },
      error: (error) => this.aviso.set({ texto: this.api.mensaje(error), error: true }),
    });
  }

  private ajustarCamposPorCargo(cargo: Cargo): void {
    const { numeroControl, carrera } = this.formulario.controls;
    if (cargo === 'Alumno') {
      numeroControl.enable();
      carrera.enable();
    } else {
      numeroControl.reset('');
      carrera.reset('Ninguna');
      numeroControl.disable();
      carrera.disable();
    }
  }

  private idRol(cargo: Cargo): number {
    if (cargo === 'Alumno') return 1;
    if (cargo === 'Encargado') return 2;
    return 3;
  }

  onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.aviso.set({ texto: 'Revisa los campos marcados antes de continuar.', error: true });
      return;
    }

    const valores = this.formulario.getRawValue();
    const correoInstitucional = valores.correoInstitucional.trim();
    const payload = {
      nombre: valores.nombres.trim(),
      apellidoP: valores.apellidoPaterno.trim(),
      apellidoM: valores.apellidoMaterno.trim() || null,
      genero: valores.genero.trim(),
      noDeControl: valores.cargo === 'Alumno' ? valores.numeroControl.trim() : null,
      idCarrera: valores.cargo === 'Alumno' ? this.datos.idCarreraPorNombre(valores.carrera, this.carrerasApi) : null,
      emailInstitucional: correoInstitucional,
      email: valores.correoOpcional.trim() || correoInstitucional,
      telefono: valores.numeroTelefonico.trim(),
      password: valores.contrasena,
      idRol: this.idRol(valores.cargo),
    };

    this.api.post('usuarios', payload).subscribe({
      next: () => {
        this.aviso.set({ texto: 'Usuario registrado correctamente.', error: false });
        void this.router.navigate(['/administrador', 'administrar-usuario']);
      },
      error: (error) => this.aviso.set({ texto: this.api.mensaje(error), error: true }),
    });
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  elegirCargo(cargo: Cargo): void {
    this.formulario.controls.cargo.setValue(cargo);
  }

  alternarContrasena(): void {
    this.verContrasena.update((visible) => !visible);
  }

  campoInvalido(campo: string): boolean {
    const control = this.formulario.get(campo);
    return !!control && control.touched && control.invalid;
  }

  enviar(): void {
    this.onSubmit();
  }

  limpiar(): void {
    this.formulario.reset();
    this.formulario.markAsPristine();
    this.formulario.markAsUntouched();
    this.ajustarCamposPorCargo(this.formulario.controls.cargo.value);
    this.aviso.set(null);
  }

  cerrarAviso(): void {
    this.aviso.set(null);
  }
}
