import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AdminLayoutComponent } from '../../../components/Administrador/admin-layout/admin-layout';
import { AuthService } from '../../../core/auth.service';

export interface CategoriaActividad {
  id: string;
  titulo: string;
  imagen: string;
  descripcionImagen: string;
}

@Component({
  imports: [AdminLayoutComponent],
  selector: 'app-administrar-actividades',
  styleUrl: './administrar-actividades.css',
  templateUrl: './administrar-actividades.html',
})
export class AdministrarActividades {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly categorias: CategoriaActividad[] = [
    {
      id: 'academicas',
      titulo: 'Academicas',
      imagen: '/categorias/academicas.jpg',
      descripcionImagen: 'Matraz con líquido morado, modelo de ADN y microscopio',
    },
    {
      id: 'culturales',
      titulo: 'Culturales',
      imagen: '/categorias/culturales.jpg',
      descripcionImagen: 'Mástil de una guitarra clásica tocada por una persona',
    },
    {
      id: 'deportivas',
      titulo: 'Deportivas',
      imagen: '/categorias/deportivas.jpg',
      descripcionImagen: 'Balones de básquetbol, fútbol americano, fútbol y pelotas de béisbol y tenis',
    },
  ];

  readonly descripciones: Record<string, string> = {
    academicas: 'Talleres, seminarios y competencias de carácter académico.',
    culturales: 'Música, danza, arte y expresiones de nuestra cultura.',
    deportivas: 'Disciplinas deportivas y convivencia saludable.',
  };

  readonly iconos: Record<string, string> = {
    academicas: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7 15h10',
    culturales: 'M9 18V5l12-2v13M9 9l12-2M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    deportivas: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18M3 12h18M5.6 5.6c3.2 3.2 3.2 9.6 0 12.8M18.4 5.6c-3.2 3.2-3.2 9.6 0 12.8',
  };

  readonly busqueda = signal('');
  readonly categoriaActiva = signal<string | null>(null);
  readonly imagenesFallidas = signal<string[]>([]);
  readonly aviso = signal('');

  readonly categoriasVisibles = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    if (!texto) return this.categorias;
    return this.categorias.filter((categoria) => categoria.titulo.toLowerCase().includes(texto));
  });

  seleccionarCategoria(categoria: CategoriaActividad): void {
    void this.router.navigate(['/administrador', `actividades-${categoria.id}`]);
  }

  volver(): void {
    void this.router.navigate(['/administrador', 'inicio']);
  }

  cerrarSesion(): void {
    this.auth.logout();
  }

  elegirCategoria(categoria: CategoriaActividad): void {
    this.categoriaActiva.set(categoria.id);
    this.seleccionarCategoria(categoria);
  }

  limpiarBusqueda(): void {
    this.busqueda.set('');
  }

  marcarImagen(id: string): void {
    if (!this.imagenesFallidas().includes(id)) {
      this.imagenesFallidas.update((ids) => [...ids, id]);
    }
  }

  cerrarAviso(): void {
    this.aviso.set('');
  }
}
