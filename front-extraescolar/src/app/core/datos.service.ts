import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { ApiService } from './api.service';
import { esInscripcionVigente, idUsuarioSesion, rolSesion, ROLES } from './constantes';
import {
  ActividadApi,
  ActividadRequisitoApi,
  ActividadVista,
  CarreraApi,
  GrupoApi,
  GrupoVista,
  HorarioApi,
  InscripcionApi,
  MensajeGrupoApi,
  RequisitoApi,
  RolApi,
  TipoActividadApi,
  UsuarioApi,
} from './models';

@Injectable({ providedIn: 'root' })
export class DatosService {
  private readonly api = inject(ApiService);

  readonly categorias: Record<number, string> = {
    1: 'academicas',
    2: 'culturales',
    3: 'deportivas',
  };

  listarUsuarios(): Observable<UsuarioApi[]> {
    return this.api.get<UsuarioApi[]>('usuarios');
  }

  listarEncargados(): Observable<UsuarioApi[]> {
    return this.api.get<UsuarioApi[]>('usuarios/encargados');
  }

  listarRoles(): Observable<RolApi[]> {
    return this.api.get<RolApi[]>('roles');
  }

  listarCarreras(): Observable<CarreraApi[]> {
    return this.api.get<CarreraApi[]>('carreras');
  }

  listarTiposActividad(): Observable<TipoActividadApi[]> {
    return this.api.get<TipoActividadApi[]>('tipos-actividad');
  }

  listarActividades(): Observable<ActividadApi[]> {
    return this.api.get<ActividadApi[]>('actividades');
  }

  listarGrupos(periodo?: string): Observable<GrupoApi[]> {
    const params: Record<string, string | number> = {};
    if (periodo) params['periodo'] = periodo;
    const id = idUsuarioSesion();
    if (id && rolSesion() === ROLES.ENCARGADO) params['idUsuario'] = id;
    return this.api.get<GrupoApi[]>('grupos', Object.keys(params).length ? params : undefined);
  }

  listarInscripciones(): Observable<InscripcionApi[]> {
    const params: Record<string, string | number> = {};
    const id = idUsuarioSesion();
    const rol = rolSesion();
    if (id && rol && rol !== ROLES.ADMINISTRADOR) {
      params['idUsuario'] = id;
      params['rol'] = rol;
    }
    return this.api.get<InscripcionApi[]>('inscripciones', Object.keys(params).length ? params : undefined);
  }

  listarHorarios(): Observable<HorarioApi[]> {
    return this.api.get<HorarioApi[]>('horarios');
  }

  listarMensajes(): Observable<MensajeGrupoApi[]> {
    return this.api.get<MensajeGrupoApi[]>('mensajes-grupo');
  }

  listarRequisitos(): Observable<RequisitoApi[]> {
    return this.api.get<RequisitoApi[]>('requisitos');
  }

  listarActividadRequisitos(): Observable<ActividadRequisitoApi[]> {
    return this.api.get<ActividadRequisitoApi[]>('actividad-requisito');
  }

  actividades(): Observable<ActividadVista[]> {
    return forkJoin([this.listarActividades(), this.listarCarreras()]).pipe(
      map(([actividades, carreras]) =>
        actividades.map((actividad) => ({
          id: actividad.idActividad,
          nombre: actividad.nombre,
          creditos: actividad.creditos,
          carrera: this.nombreCarrera(actividad.idCarrera, carreras) ?? 'Ninguna',
          idCarrera: actividad.idCarrera,
          idTipoDeActividad: actividad.idTipoDeActividad,
          categoria: this.categoriaNombre(actividad.idTipoDeActividad),
        }))
      )
    );
  }

  grupos(): Observable<GrupoVista[]> {
    return forkJoin([
      this.listarGrupos(),
      this.listarActividades(),
      this.listarUsuarios(),
      this.listarInscripciones(),
      this.listarHorarios(),
      this.listarRequisitos(),
      this.listarActividadRequisitos(),
    ]).pipe(
      map(([grupos, actividades, usuarios, inscripciones, horarios, requisitos, relación]) =>
        grupos.map((grupo) => this.mapearGrupo(grupo, actividades, usuarios, inscripciones, horarios, requisitos, relación))
      )
    );
  }

  categoriaNombre(id: number): string {
    return this.categorias[id] ?? 'academicas';
  }

  categoriaId(categoria: string): number {
    const entrada = Object.entries(this.categorias).find(([, nombre]) => nombre === categoria);
    return entrada ? Number(entrada[0]) : 1;
  }

  nombreCarrera(id: number | null | undefined, carreras: CarreraApi[]): string | null {
    if (id == null) return null;
    return carreras.find((carrera) => carrera.idCarrera === id)?.nombre ?? null;
  }

  idCarreraPorNombre(nombre: string, carreras: CarreraApi[]): number | null {
    if (!nombre || nombre === 'Ninguna' || nombre === 'Todas') return null;
    return carreras.find((carrera) => carrera.nombre === nombre)?.idCarrera ?? null;
  }

  crearActividad(actividad: Partial<ActividadApi>): Observable<ActividadApi> {
    return this.api.post<ActividadApi>('actividades', actividad);
  }

  actualizarActividad(id: number, actividad: Partial<ActividadApi>): Observable<unknown> {
    return this.api.patch(`actividades/${id}`, actividad);
  }

  eliminarActividad(id: number): Observable<unknown> {
    return this.api.delete(`actividades/${id}`);
  }

  crearGrupo(grupo: Partial<GrupoApi>): Observable<GrupoApi> {
    return this.api.post<GrupoApi>('grupos', grupo);
  }

  actualizarGrupo(id: number, grupo: Partial<GrupoApi>): Observable<unknown> {
    return this.api.patch(`grupos/${id}`, grupo);
  }

  guardarRequisitosGrupo(id: number, requisitos: string): Observable<unknown> {
    return this.api.patch(`grupos/${id}/requisitos`, { requisitos });
  }

  eliminarGrupo(id: number): Observable<unknown> {
    return this.api.delete(`grupos/${id}`);
  }

  crearInscripcion(inscripcion: Partial<InscripcionApi>): Observable<InscripcionApi> {
    const id = idUsuarioSesion();
    const cuerpo = id ? { ...inscripcion, idUsuario: id } : inscripcion;
    return this.api.post<InscripcionApi>('inscripciones', cuerpo);
  }

  darDeBajaInscripcion(id: number): Observable<unknown> {
    const idUsuario = idUsuarioSesion();
    return this.api.delete(`inscripciones/${id}`, idUsuario ? { idUsuario } : undefined);
  }

  crearMensaje(mensaje: Partial<MensajeGrupoApi>): Observable<MensajeGrupoApi> {
    return this.api.post<MensajeGrupoApi>('mensajes-grupo', mensaje);
  }

  eliminarMensaje(id: number): Observable<unknown> {
    return this.api.delete(`mensajes-grupo/${id}`);
  }

  private mapearGrupo(
    grupo: GrupoApi,
    actividades: ActividadApi[],
    usuarios: UsuarioApi[],
    inscripciones: InscripcionApi[],
    horarios: HorarioApi[],
    requisitos: RequisitoApi[],
    relación: ActividadRequisitoApi[]
  ): GrupoVista {
    const horariosGrupo = horarios.filter((horario) => horario.idGrupo === grupo.idGrupo);
    const horas = horariosGrupo.map((horario) => horario.horaInicio).sort();
    const encargado = usuarios.find((usuario) => usuario.idUsuario === grupo.idUsuario);
    const actividad = actividades.find((item) => item.idActividad === grupo.idActividad);
    const requisitosPropios = (grupo.requisitos ?? '')
      .split(/[\n,]+/)
      .map((requisito) => requisito.trim())
      .filter((requisito) => Boolean(requisito));
    const requisitosActividad = relación
      .filter((item) => item.idActividad === grupo.idActividad)
      .map((item) => requisitos.find((req) => req.idRequisito === item.idRequisito)?.descripcion)
      .filter((item): item is string => Boolean(item));
    return {
      id: grupo.idGrupo,
      clave: grupo.clave,
      periodo: grupo.periodo,
      nivel: 'Estándar',
      dias: [...new Set(horariosGrupo.map((horario) => horario.dia))],
      horaInicio: horas[0] ?? '',
      horaFin: horariosGrupo.find((horario) => horario.horaInicio === horas[0])?.horaFin ?? '',
      encargado: encargado ? `${encargado.nombre} ${encargado.apellidoP ?? ''}`.trim() : 'Sin asignar',
      cupoActual: inscripciones.filter(
        (inscripcion) => inscripcion.idGrupo === grupo.idGrupo && esInscripcionVigente(inscripcion.estatus)
      ).length,
      cupoMinimo: grupo.cupoMinimo,
      cupoMaximo: grupo.cupoMaximo,
      genero: grupo.genero,
      lugar: 'Por asignar',
      requisitos: requisitosPropios.length ? requisitosPropios : requisitosActividad,
      idActividad: grupo.idActividad,
      idUsuario: grupo.idUsuario,
      actividad: actividad?.nombre ?? '',
      horarios: horariosGrupo,
    };
  }
}
