import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, map, Observable, of, tap } from 'rxjs';
import { ApiService } from './api.service';
import { MensajeApi, RolFront, UsuarioApi } from './models';

const CLAVE_SESION = 'extraescolares-usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly usuario = signal<UsuarioApi | null>(this.restaurar());

  login(email: string, password: string): Observable<UsuarioApi> {
    return this.api
      .post<UsuarioApi>('auth/login', { email, password })
      .pipe(tap((usuario) => this.guardar(usuario)));
  }

  logout(redirigir = true): void {
    sessionStorage.removeItem(CLAVE_SESION);
    this.usuario.set(null);
    if (redirigir) void this.router.navigate(['/login']);
  }

  rol(): RolFront | null {
    const id = this.usuario()?.idRol;
    if (id === 1) return 'alumno';
    if (id === 2) return 'encargado';
    if (id === 3) return 'administrador';
    return null;
  }

  esRol(rol: RolFront): boolean {
    return this.rol() === rol;
  }

  perfil(rol: RolFront): Observable<UsuarioApi> {
    const actual = this.usuario();
    if (actual && this.idRol(rol) === actual.idRol) {
      return this.api.get<UsuarioApi>(`usuarios/${actual.idUsuario}`).pipe(
        map((usuario) => ({ ...usuario, foto: actual.foto ?? usuario.foto ?? null })),
        tap((usuario) => this.guardar(usuario))
      );
    }
    return this.api.get<UsuarioApi[]>('usuarios').pipe(
      map((usuarios) => usuarios.find((usuario) => usuario.idRol === this.idRol(rol))),
      map((usuario) => {
        if (!usuario) throw new Error(`No hay usuarios con el rol ${rol}`);
        return usuario;
      }),
      tap((usuario) => this.guardar(usuario))
    );
  }

  cambiarContrasena(actual: string, nueva: string): Observable<MensajeApi> {
    const email = this.usuario()?.email ?? '';
    return this.api.post<MensajeApi>('auth/cambiar-contrasena', {
      email,
      contrasenaActual: actual,
      nuevaContrasena: nueva,
    });
  }

  subirFoto(foto: string): Observable<MensajeApi> {
    const idUsuario = this.usuario()?.idUsuario;
    if (!idUsuario) throw new Error('No hay sesión activa');
    return this.api.post<MensajeApi>('auth/foto', { idUsuario, foto }).pipe(
      tap(() => {
        const usuario = this.usuario();
        if (usuario) this.guardar({ ...usuario, foto });
      })
    );
  }

  recuperarClave(email: string): Observable<MensajeApi & { clave?: string }> {
    return this.api.post<MensajeApi & { clave?: string }>('auth/recuperar-clave', { email });
  }

  validarClave(clave: string): Observable<{ email: string }> {
    return this.api.post<{ email: string }>('auth/validar-clave', { clave });
  }

  restablecerContrasena(email: string, nueva: string): Observable<MensajeApi> {
    return this.api.post<MensajeApi>('auth/restablecer-contrasena', { email, nuevaContrasena: nueva });
  }

  datosSesion(): Observable<{ usuario: UsuarioApi; roles: { idRol: number; nombre: string }[] }> {
    const actual = this.usuario();
    if (actual) return of({ usuario: actual, roles: [] });
    return forkJoin([this.api.get<UsuarioApi[]>('usuarios'), this.api.get<{ idRol: number; nombre: string }[]>('roles')]).pipe(
      map(([usuarios, roles]) => ({ usuario: usuarios[0], roles }))
    );
  }

  private idRol(rol: RolFront): number {
    if (rol === 'alumno') return 1;
    if (rol === 'encargado') return 2;
    return 3;
  }

  private guardar(usuario: UsuarioApi): void {
    const anterior = this.usuario();
    const completo = { ...usuario, foto: usuario.foto ?? anterior?.foto ?? null };
    this.usuario.set(completo);
    try {
      sessionStorage.setItem(CLAVE_SESION, JSON.stringify(completo));
    } catch {
      this.usuario.set(completo);
    }
  }

  private restaurar(): UsuarioApi | null {
    try {
      const dato = sessionStorage.getItem(CLAVE_SESION);
      return dato ? (JSON.parse(dato) as UsuarioApi) : null;
    } catch {
      return null;
    }
  }
}
