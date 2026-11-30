import { RolFront } from './models';

export const CLAVE_SESION_USUARIO = 'extraescolares-usuario';

export function idUsuarioSesion(): number | null {
  try {
    const dato = sessionStorage.getItem(CLAVE_SESION_USUARIO);
    if (!dato) return null;
    const usuario = JSON.parse(dato) as { idUsuario?: number | string };
    const id = Number(usuario.idUsuario);
    return Number.isFinite(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export function rolSesion(): string | null {
  try {
    const dato = sessionStorage.getItem(CLAVE_SESION_USUARIO);
    if (!dato) return null;
    const usuario = JSON.parse(dato) as { rol?: string };
    return usuario.rol ?? null;
  } catch {
    return null;
  }
}

export const ROLES = {
  ALUMNO: 'Alumno',
  ENCARGADO: 'Encargado',
  ADMINISTRADOR: 'Administrador',
} as const;

export const ESTATUS = {
  INSCRITO: 'inscrito',
  BAJA: 'Baja',
  CANCELADA: 'Cancelada',
} as const;

export const ROL_FRONT_POR_NOMBRE: Record<string, RolFront> = {
  [ROLES.ALUMNO]: 'alumno',
  [ROLES.ENCARGADO]: 'encargado',
  [ROLES.ADMINISTRADOR]: 'administrador',
};

export function esInscrito(estatus: string | null | undefined): boolean {
  return (estatus ?? '').trim().toLowerCase() === ESTATUS.INSCRITO.toLowerCase();
}

export function esInscripcionVigente(estatus: string | null | undefined): boolean {
  const valor = (estatus ?? '').trim().toLowerCase();
  return valor !== ESTATUS.BAJA.toLowerCase() && valor !== ESTATUS.CANCELADA.toLowerCase();
}
