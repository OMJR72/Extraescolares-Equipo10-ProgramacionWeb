import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, map, Observable, of, tap, throwError } from 'rxjs';
import { ApiService } from './api.service';
import { CLAVE_SESION_USUARIO, idUsuarioSesion, ROLES, ROL_FRONT_POR_NOMBRE } from './constantes';
import { MensajeApi, RolFront, UsuarioApi } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private static readonly NOMBRE_ROL_POR_ID: Record<number, string> = {
    1: ROLES.ALUMNO,
    2: ROLES.ENCARGADO,
    3: ROLES.ADMINISTRADOR,
  };

  private static readonly NOMBRE_ROL_FRONT: Record<RolFront, string> = {
    alumno: ROLES.ALUMNO,
    encargado: ROLES.ENCARGADO,
    administrador: ROLES.ADMINISTRADOR,
  };

  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly usuario = signal<UsuarioApi | null>(this.restaurar());

  login(email: string, password: string, rol: RolFront): Observable<UsuarioApi> {
    return this.api
      .post<UsuarioApi>('auth/login', {
        email,
        password,
        rol: AuthService.NOMBRE_ROL_FRONT[rol],
      })
      .pipe(tap((usuario) => this.guardar(usuario)));
  }

  logout(redirigir = true): void {
    this.api.post<MensajeApi>('auth/logout', {}).subscribe({ error: () => undefined });
    sessionStorage.removeItem(CLAVE_SESION_USUARIO);
    this.usuario.set(null);
    if (redirigir) void this.router.navigate(['/login']);
  }

  rol(): RolFront | null {
    const usuario = this.usuario();
    if (!usuario) return null;
    const porNombre = ROL_FRONT_POR_NOMBRE[usuario.rol ?? ''];
    if (porNombre) return porNombre;
    if (usuario.idRol === 1) return 'alumno';
    if (usuario.idRol === 2) return 'encargado';
    if (usuario.idRol === 3) return 'administrador';
    return null;
  }

  esRol(rol: RolFront): boolean {
    return this.rol() === rol;
  }

  perfil(rol: RolFront): Observable<UsuarioApi> {
    const actual = this.usuario();
    const id = actual?.idUsuario ?? idUsuarioSesion();
    if (!id) {
      return throwError(() => new Error('No hay sesión activa.'));
    }
    return this.api.get<UsuarioApi>(`usuarios/${id}`).pipe(
      map((usuario) => ({
        ...usuario,
        rol: usuario.rol
          ?? AuthService.NOMBRE_ROL_POR_ID[usuario.idRol ?? 0]
          ?? AuthService.NOMBRE_ROL_FRONT[rol]
          ?? actual?.rol,
        foto: actual?.foto ?? usuario.foto ?? null,
      })),
      tap((usuario) => this.guardar(usuario))
    );
  }

  cambiarContrasena(actual: string, nueva: string): Observable<MensajeApi> {
    const email = this.usuario()?.email;
    if (!email) {
      return throwError(() => new Error('No hay correo en la sesión. Cierra sesión y vuelve a entrar.'));
    }
    return this.api.post<MensajeApi>('auth/cambiar-contrasena', {
      email,
      contrasenaActual: actual,
      nuevaContrasena: nueva,
    });
  }

  subirFoto(foto: string): Observable<MensajeApi> {
    const idUsuario = this.usuario()?.idUsuario ?? idUsuarioSesion();
    if (!idUsuario) return throwError(() => new Error('No hay sesión activa.'));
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

  private guardar(usuario: UsuarioApi): void {
    const anterior = this.usuario();
    const completo = {
      ...usuario,
      rol: usuario.rol ?? anterior?.rol,
      foto: usuario.foto ?? anterior?.foto ?? null,
    };
    this.usuario.set(completo);
    try {
      sessionStorage.setItem(CLAVE_SESION_USUARIO, JSON.stringify(completo));
    } catch {
      this.usuario.set(completo);
    }
  }

  private restaurar(): UsuarioApi | null {
    try {
      const dato = sessionStorage.getItem(CLAVE_SESION_USUARIO);
      return dato ? (JSON.parse(dato) as UsuarioApi) : null;
    } catch {
      return null;
    }
  }
}
