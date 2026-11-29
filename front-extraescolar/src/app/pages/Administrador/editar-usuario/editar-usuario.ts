import { Component, DestroyRef, HostListener, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, map, Observable } from 'rxjs';
import { AdminLayoutComponent } from '../../../components/Administrador/admin-layout/admin-layout';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { DatosService } from '../../../core/datos.service';
import { CarreraApi, UsuarioApi } from '../../../core/models';

export type Cargo = 'Alumno' | 'Encargado' | 'Administrador';

@Component({
  imports: [ReactiveFormsModule, RouterLink, AdminLayoutComponent],
  selector: 'app-editar-usuario',
  styleUrl: './editar-usuario.css',
  templateUrl: './editar-usuario.html',
})
export class EditarUsuario implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly api = inject(ApiService);
  private readonly datos = inject(DatosService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  private carrerasApi: CarreraApi[] = [];
  private usuarioId: number | null = null;

  readonly cargos: Cargo[] = ['Alumno', 'Encargado', 'Administrador'];
  readonly carreras: string[] = ['Ninguna'];

  readonly menuCargoAbierto = signal(false);
  readonly mostrarModal = signal(false);
  readonly mostrarExito = signal(false);
  readonly cargoActual = signal<Cargo>('Alumno');
  readonly verContrasena = signal(false);
  readonly aviso = signal('');
  readonly requiereConfirmacion = signal(true);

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
    contrasena: new FormControl('', { nonNullable: true, validators: [Validators.minLength(6)] }),
  });

  constructor() {
    this.formulario.controls.cargo.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cargo) => this.ajustarCamposPorCargo(cargo));
    this.ajustarCamposPorCargo(this.formulario.controls.cargo.value);
  }

  ngOnInit(): void {
    forkJoin([this.datos.listarCarreras(), this.usuarioActual()]).subscribe({
      next: ([carreras, usuario]) => {
        this.carrerasApi = carreras;
        this.carreras.length = 0;
        this.carreras.push('Ninguna', ...carreras.map((carrera) => carrera.nombre));
        this.usuarioId = usuario.idUsuario;
        this.precargarFormulario(usuario, carreras);
      },
      error: (error) => this.aviso.set(this.api.mensaje(error)),
    });
  }

  private usuarioActual(): Observable<UsuarioApi> {
    const id = this.route.snapshot.paramMap.get('id') ?? this.auth.usuario()?.idUsuario?.toString();
    if (id) return this.api.get<UsuarioApi>(`usuarios/${id}`);
    return this.api.get<UsuarioApi[]>('usuarios').pipe(
      map((usuarios) => {
        if (!usuarios.length) throw new Error('No hay usuarios disponibles.');
        return usuarios[0];
      }),
    );
  }

  private precargarFormulario(usuario: UsuarioApi, carreras: CarreraApi[]): void {
    const cargo = this.cargoPorId(usuario.idRol);
    const correoInstitucional = usuario.emailInstitucional || usuario.email || '';
    this.formulario.reset(
      {
        cargo,
        nombres: usuario.nombre ?? '',
        apellidoPaterno: usuario.apellidoP ?? '',
        apellidoMaterno: usuario.apellidoM ?? '',
        genero: usuario.genero ?? '',
        numeroControl: usuario.noDeControl ?? '',
        carrera: this.datos.nombreCarrera(usuario.idCarrera ?? null, carreras) ?? 'Ninguna',
        correoInstitucional,
        correoOpcional: usuario.email && usuario.email !== correoInstitucional ? usuario.email : '',
        numeroTelefonico: usuario.telefono ?? '',
        contrasena: '',
      },
      { emitEvent: false },
    );
    this.ajustarCamposPorCargo(cargo);
  }

  private cargoPorId(idRol: number): Cargo {
    if (idRol === 1) return 'Alumno';
    if (idRol === 2) return 'Encargado';
    return 'Administrador';
  }

  private idRol(cargo: Cargo): number {
    if (cargo === 'Alumno') return 1;
    if (cargo === 'Encargado') return 2;
    return 3;
  }

  private ajustarCamposPorCargo(cargo: Cargo): void {
    this.cargoActual.set(cargo);
    const { carrera } = this.formulario.controls;
    if (cargo === 'Alumno') {
      carrera.enable({ emitEvent: false });
    } else {
      carrera.reset('Ninguna', { emitEvent: false });
      carrera.disable({ emitEvent: false });
    }
  }

  alternarMenuCargo(): void {
    this.menuCargoAbierto.update((abierto) => !abierto);
  }

  seleccionarCargo(cargo: Cargo): void {
    this.formulario.controls.cargo.setValue(cargo);
    this.menuCargoAbierto.set(false);
  }

  @HostListener('document:click', ['$event'])
  cerrarMenuAlHacerClicAfuera(evento: Event): void {
    const objetivo = evento.target as HTMLElement | null;
    if (this.menuCargoAbierto() && !objetivo?.closest('.split')) {
      this.menuCargoAbierto.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  alPresionarEscape(): void {
    this.menuCargoAbierto.set(false);
    if (this.mostrarModal()) {
      this.cerrarModal();
    }
  }

  onSubmit(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    if (this.requiereConfirmacion()) {
      this.mostrarModal.set(true);
      return;
    }

    this.guardar();
  }

  confirmarGuardado(): void {
    this.mostrarModal.set(false);
    this.guardar();
  }

  guardar(): void {
    if (this.usuarioId === null) {
      this.aviso.set('No se encontró el usuario a editar.');
      return;
    }

    const valores = this.formulario.getRawValue();
    const correoInstitucional = valores.correoInstitucional.trim();
    const payload: Record<string, unknown> = {
      nombre: valores.nombres.trim(),
      apellidoP: valores.apellidoPaterno.trim(),
      apellidoM: valores.apellidoMaterno.trim() || null,
      genero: valores.genero.trim(),
      noDeControl: valores.cargo === 'Alumno' ? valores.numeroControl.trim() : null,
      idCarrera: valores.cargo === 'Alumno' ? this.datos.idCarreraPorNombre(valores.carrera, this.carrerasApi) : null,
      emailInstitucional: correoInstitucional,
      email: valores.correoOpcional.trim() || correoInstitucional,
      telefono: valores.numeroTelefonico.trim(),
      idRol: this.idRol(valores.cargo),
    };
    if (valores.contrasena) payload['password'] = valores.contrasena;

    this.api.patch(`usuarios/${this.usuarioId}`, payload).subscribe({
      next: () => {
        this.aviso.set('');
        this.mostrarExito.set(true);
      },
      error: (error) => this.aviso.set(this.api.mensaje(error)),
    });
  }

  cerrarModal(): void {
    this.mostrarModal.set(false);
  }

  cerrarExito(): void {
    this.mostrarExito.set(false);
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  alternarContrasena(): void {
    this.verContrasena.update((visible) => !visible);
  }

  campoInvalido(campo: string): boolean {
    const control = this.formulario.get(campo);
    return !!control && control.touched && control.invalid;
  }
}
