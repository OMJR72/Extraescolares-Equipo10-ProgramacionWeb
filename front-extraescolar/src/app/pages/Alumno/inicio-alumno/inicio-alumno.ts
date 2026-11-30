import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { esInscrito } from '../../../core/constantes';
import { DatosService } from '../../../core/datos.service';
import { HorarioApi } from '../../../core/models';

interface TarjetaResumen {
  etiqueta: string;
  valor: string;
  detalle: string;
  ruta: string;
  tono: 'info' | 'success' | 'warning';
}

interface Guia {
  titulo: string;
  texto: string;
  ruta: string;
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const DIAS_NORMALIZADOS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

@Component({
  selector: 'app-inicio-alumno',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './inicio-alumno.html',
  styleUrl: './inicio-alumno.css'
})
export class InicioAlumnoComponent {
  private readonly auth = inject(AuthService);
  private readonly datos = inject(DatosService);
  private readonly api = inject(ApiService);

  readonly cargando = signal(true);
  readonly bannerEtiqueta = signal('Sin inscripción');
  readonly bannerTitulo = signal('Comienza tu participación');
  readonly bannerTexto = signal('Inscríbete en una actividad para consultar tu grupo, tus créditos y tus horarios.');

  readonly tarjetas = signal<TarjetaResumen[]>(
    this.tarjetasSinInscripcion('Inscríbete en una actividad para ver tu información.')
  );

  readonly guias: Guia[] = [
    {
      titulo: '¿Qué son las actividades complementarias?',
      texto: 'Aquí encontrarás información sobre las actividades complementarias disponibles para los alumnos.',
      ruta: 'M4 5h11l5 5v9H4zM15 5v5h5M8 14h8M8 17h5'
    },
    {
      titulo: 'Objetivo',
      texto: 'Conoce las actividades que ofrece nuestra institución y participa en ellas.',
      ruta: 'M12 3l2.6 5.4 6 .9-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6L3.4 9.3l6-.9z'
    },
    {
      titulo: '¿Cómo me registro?',
      texto: 'Selecciona una actividad, consulta sus horarios y realiza tu inscripción.',
      ruta: 'M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4M9 3h12v12M9 12l11-9'
    }
  ];

  constructor() {
    this.cargar();
  }

  private cargar(): void {
    this.cargando.set(true);

    forkJoin([
      this.auth.perfil('alumno'),
      this.datos.actividades(),
      this.datos.grupos(),
      this.datos.listarInscripciones(),
      this.datos.listarHorarios(),
    ])
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ([usuario, actividades, grupos, inscripciones, horarios]) => {
          const inscripcion = inscripciones.find(
            (item) => item.idUsuario === usuario.idUsuario && esInscrito(item.estatus)
          );

          if (!inscripcion) {
            this.tarjetas.set(this.tarjetasSinInscripcion('Aún no tienes una inscripción activa este semestre.'));
            return;
          }

          const grupo = grupos.find((item) => item.id === inscripcion.idGrupo);
          const actividad = actividades.find((item) => item.id === grupo?.idActividad);
          const horariosGrupo = horarios.filter((item) => item.idGrupo === inscripcion.idGrupo);
          const proximo = this.proximoHorario(horariosGrupo);

          this.bannerEtiqueta.set('Inscripción activa');
          this.bannerTitulo.set('Estás listo para participar');
          this.bannerTexto.set('Consulta tus actividades, revisa tu grupo y mantente al pendiente del foro.');
          this.tarjetas.set([
            {
              etiqueta: 'Actividad inscrita',
              valor: actividad?.nombre ?? 'Sin inscripción',
              detalle: `Encargado: ${grupo?.encargado ?? 'Sin asignar'}`,
              ruta: 'M3 11.2 12 3l9 8.2V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
              tono: 'success'
            },
            {
              etiqueta: 'Créditos',
              valor: actividad ? String(actividad.creditos) : '—',
              detalle: 'Créditos de la actividad',
              ruta: 'M12 3 3 8l9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5',
              tono: 'info'
            },
            {
              etiqueta: 'Próximo horario',
              valor: proximo ? `${this.nombreDia(proximo.dia)} ${this.hora(proximo.horaInicio)}` : '—',
              detalle: proximo
                ? `${this.hora(proximo.horaInicio)} - ${this.hora(proximo.horaFin)} · Por asignar`
                : 'Sin horario asignado para tu grupo',
              ruta: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2',
              tono: 'warning'
            }
          ]);
        },
        error: (error) => {
          this.tarjetas.set(this.tarjetasSinInscripcion(this.api.mensaje(error)));
        },
      });
  }

  private tarjetasSinInscripcion(detalle: string): TarjetaResumen[] {
    return [
      {
        etiqueta: 'Actividad inscrita',
        valor: 'Sin inscripción',
        detalle,
        ruta: 'M3 11.2 12 3l9 8.2V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
        tono: 'success'
      },
      {
        etiqueta: 'Créditos',
        valor: '—',
        detalle: 'Créditos de la actividad',
        ruta: 'M12 3 3 8l9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5',
        tono: 'info'
      },
      {
        etiqueta: 'Próximo horario',
        valor: '—',
        detalle: 'Sin horario asignado',
        ruta: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2',
        tono: 'warning'
      }
    ];
  }

  private proximoHorario(horarios: HorarioApi[]): HorarioApi | null {
    if (!horarios.length) {
      return null;
    }

    const ahora = new Date();
    const hoy = ahora.getDay();
    const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();
    const ordenados = [...horarios].sort(
      (a, b) => this.indiceDia(a.dia) - this.indiceDia(b.dia) || a.horaInicio.localeCompare(b.horaInicio)
    );

    const futuro = ordenados.find((horario) => {
      const dia = this.indiceDia(horario.dia);
      const [horas, minutos] = horario.horaInicio.split(':').map(Number);
      return dia > hoy || (dia === hoy && horas * 60 + minutos >= minutosAhora);
    });

    return futuro ?? ordenados[0];
  }

  private nombreDia(dia: string): string {
    const indice = this.indiceDia(dia);
    return indice >= 0 ? DIAS[indice] : dia;
  }

  private indiceDia(dia: string): number {
    const normalizado = dia.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return DIAS_NORMALIZADOS.indexOf(normalizado);
  }

  private hora(valor: string): string {
    return valor.slice(0, 5);
  }
}
