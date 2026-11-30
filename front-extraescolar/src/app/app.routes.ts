import { Routes } from '@angular/router';
import { soloRol } from './core/rol.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login')
        .then(m => m.LoginComponent)
  },

  {
    path: 'alumno',
    canActivate: [soloRol('alumno')],
    loadComponent: () =>
      import('./components/Alumno/alumno-layout/alumno-layout')
        .then(m => m.AlumnoLayoutComponent),

    children: [
      {
        path: '',
        redirectTo: 'inicio',
        pathMatch: 'full'
      },
      {
        path: 'inicio',
        loadComponent: () =>
          import('./pages/Alumno/inicio-alumno/inicio-alumno')
            .then(m => m.InicioAlumnoComponent)
      },
      {
        path: 'actividades',
        loadComponent: () =>
          import('./pages/Alumno/actividades/actividades')
            .then(m => m.Actividades)
      },
      {
        path: 'mi-grupo',
        loadComponent: () =>
          import('./pages/Alumno/mi-grupo/mi-grupo')
            .then(m => m.MiGrupo)
      },
      {
        path: 'grupo',
        redirectTo: 'mi-grupo'
      },
      {
        path: 'mi-perfil',
        loadComponent: () =>
          import('./pages/Alumno/mi-perfil/mi-perfil')
            .then(m => m.MiPerfil)
      },
      {
        path: 'perfil',
        redirectTo: 'mi-perfil'
      },
      {
        path: 'editar-informacion',
        loadComponent: () =>
          import('./pages/Alumno/editar-informacion/editar-informacion')
            .then(m => m.EditarInformacion)
      },
      {
        path: 'cambiar-contrasena',
        loadComponent: () =>
          import('./pages/Alumno/cambiar-contrasena/cambiar-contrasena')
            .then(m => m.CambiarContrasena)
      },
      {
        path: 'editar-foto',
        loadComponent: () =>
          import('./pages/Alumno/editar-foto/editar-foto')
            .then(m => m.EditarFoto)
      },
      {
        path: 'foro',
        loadComponent: () =>
          import('./pages/Alumno/foro/foro')
            .then(m => m.Foro)
      }
    ]
  },

  {
    path: 'administrador',
    canActivate: [soloRol('administrador')],
    children: [
      {
        path: '',
        redirectTo: 'inicio',
        pathMatch: 'full'
      },
      {
        path: 'inicio',
        loadComponent: () =>
          import('./pages/Administrador/administrar-usuario/administrar-usuario')
            .then(m => m.AdministrarUsuario)
      },
      {
        path: 'administrar-usuario',
        loadComponent: () =>
          import('./pages/Administrador/administrar-usuario/administrar-usuario')
            .then(m => m.AdministrarUsuario)
      },
      {
        path: 'registrar-usuario',
        loadComponent: () =>
          import('./pages/Administrador/registrar-usuario/registrar-usuario')
            .then(m => m.RegistrarUsuario)
      },
      {
        path: 'editar-usuario',
        loadComponent: () =>
          import('./pages/Administrador/editar-usuario/editar-usuario')
            .then(m => m.EditarUsuario)
      },
      {
        path: 'editar-usuario/:id',
        loadComponent: () =>
          import('./pages/Administrador/editar-usuario/editar-usuario')
            .then(m => m.EditarUsuario)
      },
      {
        path: 'administrar-actividades',
        loadComponent: () =>
          import('./pages/Administrador/administrar-actividades/administrar-actividades')
            .then(m => m.AdministrarActividades)
      },
      {
        path: 'actividades-academicas',
        loadComponent: () =>
          import('./pages/Administrador/actividades-academicas/actividades-academicas')
            .then(m => m.ActividadesAcademicas)
      },
      {
        path: 'actividades-culturales',
        loadComponent: () =>
          import('./pages/Administrador/actividades-culturales/actividades-culturales')
            .then(m => m.ActividadesCulturales)
      },
      {
        path: 'actividades-deportivas',
        loadComponent: () =>
          import('./pages/Administrador/actividades-deportivas/actividades-deportivas')
            .then(m => m.ActividadesDeportivas)
      },
      {
        path: 'actividades/:categoria/:actividadId/grupos',
        loadComponent: () =>
          import('./pages/Administrador/grupos-actividad/grupos-actividad')
            .then(m => m.GruposActividad)
      },
      {
        path: 'actividades/:categoria/:actividadId/grupos/:grupoId',
        loadComponent: () =>
          import('./pages/Administrador/informacion-grupo/informacion-grupo')
            .then(m => m.InformacionGrupo)
      },
      {
        path: 'informacion-grupo',
        loadComponent: () =>
          import('./pages/Administrador/informacion-grupo/informacion-grupo')
            .then(m => m.InformacionGrupo)
      }
    ]
  },

  {
    path: 'encargado',
    canActivate: [soloRol('encargado')],
    children: [
      {
        path: '',
        redirectTo: 'inicio',
        pathMatch: 'full'
      },
      {
        path: 'inicio',
        loadComponent: () =>
          import('./pages/Encargado/bienvenido/bienvenido')
            .then(m => m.Bienvenido)
      },
      {
        path: 'bienvenido',
        redirectTo: 'inicio'
      },
      {
        path: 'mis-grupos',
        loadComponent: () =>
          import('./pages/Encargado/mis-grupos/mis-grupos')
            .then(m => m.MisGrupos)
      },
      {
        path: 'info-grupo',
        loadComponent: () =>
          import('./pages/Encargado/info-grupo/info-grupo')
            .then(m => m.InfoGrupo)
      },
      {
        path: 'mi-perfil',
        loadComponent: () =>
          import('./pages/Encargado/mi-perfil/mi-perfil')
            .then(m => m.MiPerfil)
      },
      {
        path: 'editar-informacion',
        loadComponent: () =>
          import('./pages/Encargado/editar-informacion/editar-informacion')
            .then(m => m.EditarInformacion)
      },
      {
        path: 'cambiar-contrasena',
        loadComponent: () =>
          import('./pages/Encargado/cambiar-contrasena/cambiar-contrasena')
            .then(m => m.CambiarContrasena)
      },
      {
        path: 'editar-foto',
        loadComponent: () =>
          import('./pages/Encargado/editar-foto/editar-foto')
            .then(m => m.EditarFoto)
      },
      {
        path: 'grupos/:idGrupo/foro',
        loadComponent: () =>
          import('./pages/Encargado/foro/foro')
            .then(m => m.Foro)
      },
      {
        path: 'foro',
        redirectTo: 'mis-grupos'
      },
      {
        path: 'recuperar-contrasena',
        loadComponent: () =>
          import('./pages/Encargado/recuperar-contrasena/recuperar-contrasena')
            .then(m => m.RecuperarContrasena)
      }
    ]
  },

  {
    path: 'admin/inicio-sesion',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'inicio-sesion',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'admin/:pagina',
    redirectTo: 'administrador/:pagina'
  },
  {
    path: 'actividades/:categoria/:actividadId/grupos/:grupoId',
    redirectTo: 'administrador/actividades/:categoria/:actividadId/grupos/:grupoId'
  },
  {
    path: 'actividades/:categoria/:actividadId/grupos',
    redirectTo: 'administrador/actividades/:categoria/:actividadId/grupos'
  },

  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: 'login'
  }

];
