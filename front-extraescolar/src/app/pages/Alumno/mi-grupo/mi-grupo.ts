import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { finalize, forkJoin } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { esInscrito, esInscripcionVigente } from '../../../core/constantes';
import { DatosService } from '../../../core/datos.service';
import { HorarioApi, UsuarioApi } from '../../../core/models';

interface GrupoInfo {
  actividad: string;
  encargado: string;
  grupo: string;
  aula: string;
  horario: string;
  cupo: string;
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const DIAS_NORMALIZADOS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

@Component({
  imports: [CommonModule],
  selector: 'app-mi-grupo',
  styleUrl: './mi-grupo.css',
  templateUrl: './mi-grupo.html',
})
export class MiGrupo {
  private readonly auth = inject(AuthService);
  private readonly datos = inject(DatosService);
  private readonly api = inject(ApiService);

  readonly grupo = signal<GrupoInfo>({
    actividad: 'Sin inscripción',
    encargado: '—',
    grupo: '—',
    aula: 'Por asignar',
    horario: '—',
    cupo: '0/0 estudiantes'
  });

  readonly mensaje = signal('');
  readonly errorCarga = signal('');
  readonly inscrito = signal(false);
  readonly cargando = signal(true);
  readonly descargando = signal(false);

  constructor() {
    this.cargar();
  }

  get detalles(): { etiqueta: string; valor: string; ruta: string }[] {
    const grupo = this.grupo();
    return [
      { etiqueta: 'Encargado', valor: grupo.encargado, ruta: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0' },
      { etiqueta: 'Grupo', valor: grupo.grupo, ruta: 'M4 6h16v13H4zM8 6V4h8v2M4 11h16' },
      { etiqueta: 'Aula', valor: grupo.aula, ruta: 'M3 21h18M5 21V7l7-4 7 4v14M10 21v-6h4v6' },
      { etiqueta: 'Horario', valor: grupo.horario, ruta: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2' },
      { etiqueta: 'Cupo', valor: grupo.cupo, ruta: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.9' }
    ];
  }

  get porcentajeCupo(): number {
    const [ocupado, total] = this.grupo().cupo.split('/');
    const totalNumero = parseInt(total, 10);
    return totalNumero > 0 ? Math.min(100, Math.round((Number(ocupado) / totalNumero) * 100)) : 0;
  }

  descargarHorario(): void {
    this.descargando.set(true);
    const blob = this.crearPdf();
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');

    enlace.href = url;
    enlace.download = 'horario-mi-grupo.pdf';
    enlace.click();

    setTimeout(() => URL.revokeObjectURL(url), 0);
    this.mensaje.set('Horario descargado correctamente.');
    this.descargando.set(false);
  }

  private cargar(): void {
    this.cargando.set(true);

    forkJoin([
      this.auth.perfil('alumno'),
      this.datos.listarInscripciones(),
      this.datos.listarGrupos(),
      this.datos.listarActividades(),
      this.datos.listarHorarios(),
      this.datos.listarUsuarios(),
    ])
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ([usuario, inscripciones, grupos, actividades, horarios, usuarios]) => {
          const inscripcion = inscripciones.find(
            (item) => item.idUsuario === usuario.idUsuario && esInscrito(item.estatus)
          );
          const grupo = grupos.find((item) => item.idGrupo === inscripcion?.idGrupo);

          if (!inscripcion || !grupo) {
            this.errorCarga.set('No tienes una inscripción activa. Inscríbete en una actividad para ver tu grupo.');
            return;
          }

          const actividad = actividades.find((item) => item.idActividad === grupo.idActividad);
          const encargado = usuarios.find((item) => item.idUsuario === grupo.idUsuario);
          const horariosGrupo = horarios.filter((item) => item.idGrupo === grupo.idGrupo);
          const cupoActual = inscripciones.filter(
            (item) => item.idGrupo === grupo.idGrupo && esInscripcionVigente(item.estatus)
          ).length;

          this.inscrito.set(true);
          this.errorCarga.set('');
          this.grupo.set({
            actividad: actividad?.nombre ?? 'Sin actividad',
            encargado: this.nombreCompleto(encargado),
            grupo: grupo.clave,
            aula: 'Por asignar',
            horario: this.textoHorario(horariosGrupo),
            cupo: `${cupoActual}/${grupo.cupoMaximo} estudiantes`
          });
        },
        error: (error) => {
          this.errorCarga.set(this.api.mensaje(error));
        },
      });
  }

  private nombreCompleto(usuario?: UsuarioApi): string {
    if (!usuario) {
      return 'Sin asignar';
    }
    return `${usuario.nombre} ${usuario.apellidoP ?? ''} ${usuario.apellidoM ?? ''}`.trim();
  }

  private textoHorario(horarios: HorarioApi[]): string {
    if (!horarios.length) {
      return 'Por asignar';
    }

    return horarios
      .map((horario) => `${this.nombreDia(horario.dia)} ${this.hora(horario.horaInicio)} - ${this.hora(horario.horaFin)}`)
      .join(' · ');
  }

  private nombreDia(dia: string): string {
    const indice = DIAS_NORMALIZADOS.indexOf(
      dia.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    );
    return indice >= 0 ? DIAS[indice] : dia;
  }

  private hora(valor: string): string {
    return valor.slice(0, 5);
  }

  private crearPdf(): Blob {
    const grupo = this.grupo();
    const lineas = [
      'Horario de actividad complementaria',
      `Actividad: ${grupo.actividad}`,
      `Encargado: ${grupo.encargado}`,
      `Grupo: ${grupo.grupo}`,
      `Aula: ${grupo.aula}`,
      `Horario: ${grupo.horario}`,
      `Cupo: ${grupo.cupo}`
    ].map((linea) => this.quitarAcentos(linea));

    const contenido = lineas.map((linea) => `(${this.escapePdf(linea)}) Tj`).join('\nT*\n');
    const stream = `BT\n/F1 12 Tf\n50 780 Td\n20 TL\n${contenido}\nET`;

    const objetos = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
    ];

    let pdf = '%PDF-1.4\n';
    const desplazamientos: number[] = [];

    objetos.forEach((objeto, indice) => {
      desplazamientos.push(pdf.length);
      pdf += `${indice + 1} 0 obj\n${objeto}\nendobj\n`;
    });

    const inicioXref = pdf.length;
    pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;

    desplazamientos.forEach((desplazamiento) => {
      pdf += `${desplazamiento.toString().padStart(10, '0')} 00000 n \n`;
    });

    pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF`;

    return new Blob([pdf], { type: 'application/pdf' });
  }

  private quitarAcentos(valor: string): string {
    return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  private escapePdf(valor: string): string {
    return valor.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  }
}
