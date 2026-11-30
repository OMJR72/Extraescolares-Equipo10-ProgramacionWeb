export interface UsuarioApi {
  idUsuario: number;
  nombre: string;
  apellidoP?: string | null;
  apellidoM?: string | null;
  email: string;
  password?: string | null;
  telefono?: string | null;
  emailInstitucional?: string | null;
  noDeControl?: string | null;
  genero?: string | null;
  idRol: number;
  rol?: string;
  idCarrera?: number | null;
  foto?: string | null;
}

export interface RolApi {
  idRol: number;
  nombre: string;
}

export interface CarreraApi {
  idCarrera: number;
  nombre: string;
}

export interface TipoActividadApi {
  idTipoDeActividad: number;
  nombre: string;
}

export interface ActividadApi {
  idActividad: number;
  nombre: string;
  creditos: number;
  idTipoDeActividad: number;
  idCarrera: number | null;
}

export interface GrupoApi {
  idGrupo: number;
  clave: string;
  periodo: string;
  cupoMaximo: number;
  cupoMinimo: number;
  genero: string;
  idActividad: number;
  idUsuario: number | null;
  requisitos?: string | null;
}

export interface HorarioApi {
  idHorario: number;
  dia: string;
  horaInicio: string;
  horaFin: string;
  idGrupo: number;
}

export interface InscripcionApi {
  idInscripcion: number;
  periodo: string;
  estatus: string;
  creditosObtenidos?: number | null;
  resultadoFinal?: string | null;
  idUsuario: number;
  idGrupo: number;
}

export interface RequisitoApi {
  idRequisito: number;
  descripcion: string;
}

export interface ActividadRequisitoApi {
  idActividad: number;
  idRequisito: number;
}

export interface MensajeGrupoApi {
  idMensaje: number;
  contenido: string;
  fechaHora: string;
  idUsuario: number;
  idGrupo: number;
}

export interface SesionAsistenciaApi {
  idInscripcion: number;
  idHorario: number;
  fecha: string;
  estado: string;
}

export interface MensajeApi {
  mensaje: string;
}

export interface ActividadVista {
  id: number;
  nombre: string;
  creditos: number;
  carrera: string;
  idCarrera: number | null;
  idTipoDeActividad: number;
  categoria: string;
}

export interface GrupoVista {
  id: number;
  clave: string;
  periodo: string;
  nivel: string;
  dias: string[];
  horaInicio: string;
  horaFin: string;
  encargado: string;
  cupoActual: number;
  cupoMinimo: number;
  cupoMaximo: number;
  genero: string;
  lugar: string;
  requisitos: string[];
  idActividad: number;
  idUsuario: number | null;
  actividad: string;
  horarios: HorarioApi[];
}

export type RolFront = 'alumno' | 'encargado' | 'administrador';
