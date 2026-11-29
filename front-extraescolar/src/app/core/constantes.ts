import { RolFront } from './models';

export const ROLES = {
  ESTUDIANTE: 'Estudiante',
  ENCARGADO: 'Encargado',
  ADMINISTRADOR: 'Administrador',
} as const;

export const ESTATUS = {
  INSCRITO: 'inscrito',
  BAJA: 'Baja',
  CANCELADA: 'Cancelada',
} as const;

export const ROL_FRONT_POR_NOMBRE: Record<string, RolFront> = {
  [ROLES.ESTUDIANTE]: 'alumno',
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
