import { Routes } from '@angular/router';
import { AuthGuard } from './modules/auth/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'folder/:id',
    loadComponent: () => import('./folder/folder.page').then( m => m.FolderPage)
  },
  {
    path: 'concursos',
    canActivate: [AuthGuard],
    children: [
      {
        path: '',
        data: { preload: true },
        loadComponent: () => import('./concursos/concursos.page').then(m => m.ConcursosPage)
      },
      {
        path: 'secciones',
        loadComponent: () => import('./concursos/secciones-abm/secciones-abm.page').then(m => m.SeccionesAbmPage)
      },
      {
        path: 'ranking',
        loadComponent: () => import('./concursos/ranking/ranking.page').then(m => m.RankingPage)
      },
      {
        path: 'metricas',
        loadComponent: () => import('./concursos/metricas-abm/metricas-abm.page').then(m => m.MetricasAbmPage)
      },
      {
        path: 'nuevo',
        canActivate: [AuthGuard],
        loadComponent: () => import('./concursos/concurso-post/concurso-post.page').then( m => m.ConcursoPostPage)
      },
      {
        path: 'editar/:id',
        canActivate: [AuthGuard],
        loadComponent: () => import('./concursos/concurso-post/concurso-post.page').then( m => m.ConcursoPostPage)
      },
      {
        path: ':id',
        data: { preload: true },
        loadComponent: () => import('./concursos/concurso-detail/concurso-detail.page').then( m => m.ConcursoDetailPage),
        children: [
          {
            path: 'concursantes',
            loadComponent: () => import('./concursos/concurso-detail/concursantes/concursantes.component').then(m => m.ConcursantesComponent)
          },
          {
            path: 'fotografias',
            loadComponent: () => import('./concursos/concurso-detail/fotografias/fotografias.component').then(m => m.FotografiasComponent)
          },
          {
            path: 'informacion',
            loadComponent: () => import('./concursos/concurso-detail/informacion/informacion.component').then(m => m.InformacionComponent)
          },
          {
            path: 'juzgamiento',
            loadComponent: () => import('./concursos/concurso-detail/juzgamiento/juzgamiento.component').then(m => m.JuzgamientoComponent)
          },
          {
            path: '',
            redirectTo: 'informacion',
            pathMatch: 'full'
          }
        ]
      }
    ]
  },
  {
    path: 'perfil',
    canActivate: [AuthGuard],
    children: [
      {
        path: ':id',
        loadComponent: () => import('./usuario/perfil/perfil.page').then( m => m.PerfilPage)
      },
      {
        path: 'editar',
        loadComponent: () => import('./usuario/usuario.page').then( m => m.UsuarioPage)
      }
    ]
  },
  {
    path: 'usuarios',
    canActivate: [AuthGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./usuario/usuarios-abm/usuarios-abm.page').then( m => m.UsuariosAbmPage)
      },
      {
        path: 'nuevo',
        loadComponent: () => import('./usuario/usuarios-abm/usuario-post/usuario-post.page').then( m => m.UsuarioPostPage)
      },
      {
        path: 'editar/:id',
        loadComponent: () => import('./usuario/usuarios-abm/usuario-post/usuario-post.page').then( m => m.UsuarioPostPage)
      }
  ]
},
{
  path: 'notificaciones',
  canActivate: [AuthGuard],
  loadComponent: () => import('./notificaciones/notificaciones.page').then( m => m.NotificacionesPage)
},
  {
    path: 'organizaciones',
    loadComponent: () => import('./fotoclubs-abm/fotoclubs-abm.page').then( m => m.FotoclubsAbmPage)
  },
  {
    path: 'herramientas',
    canActivate: [AuthGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./herramientas/herramientas.page').then(m => m.HerramientasPage)
      },
      {
        path: 'busqueda-fotografias',
        data: { preload: true },
        loadComponent: () => import('./herramientas/busqueda-fotografias/busqueda-fotografias.page').then(m => m.BusquedaFotografiasPage)
      },
      {
        path: 'carga-resultados',
        loadComponent: () => import('./herramientas/carga-resultados/carga-resultados.page').then(m => m.CargaResultadosPage)
      },
      {
        path: 'log-operaciones',
        loadComponent: () => import('./herramientas/log-operaciones/log-operaciones.page').then(m => m.LogOperacionesPage)
      }
    ]
  },
  {
    path: '',
    data: { preload: true },
    loadComponent: () => import('./info-centro/info-centro.page').then( m => m.InfoCentroPage),
    pathMatch: 'full'
  },
  {
    path: 'registro',
    loadComponent: () => import('./registro/registro.page').then( m => m.RegistroPage),
    pathMatch: 'full'
  },
  {
    path: 'politica-privacidad',
    loadComponent: () => import('./politica-privacidad/politica-privacidad.component').then(m => m.PoliticaPrivacidadComponent)
  },
  {
    path: 'condiciones-servicio',
    loadComponent: () => import('./condiciones-servicio/condiciones-servicio.component').then(m => m.CondicionesServicioComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./modules/auth/components/login-view/login-view.component').then(m => m.LoginViewComponent)
  },
  {
    path: 'login-redirect',
    loadComponent: () => import('./modules/auth/components/login-redirect/login-redirect.component').then(m => m.LoginRedirectComponent)
  },
  {
    path: 'recuperar-password',
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/auth/components/recuperar-password/recuperar-password-solicitud.component').then(m => m.RecuperarPasswordSolicitudComponent)
      },
      {
        path: 'codigo',
        loadComponent: () => import('./modules/auth/components/recuperar-password/recuperar-password-codigo.component').then(m => m.RecuperarPasswordCodigoComponent)
      },
      {
        path: 'exito',
        loadComponent: () => import('./modules/auth/components/recuperar-password/recuperar-password-exito.component').then(m => m.RecuperarPasswordExitoComponent)
      }
    ]
  }
];
