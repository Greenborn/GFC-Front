import { Component, OnDestroy, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { ContestService } from '../services/contest.service';
import { Contest } from '../models/contest.model';
import { Category } from '../models/category.model';
import { CategoryService } from '../services/category.service';
import { Section } from '../models/section.model';
import { SectionService } from '../services/section.service';
import type * as XLSX from 'xlsx';
import axios from 'axios';
import { firstValueFrom, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { LoadingService } from '../services/ui/loading.service';
import { AlertService } from '../services/ui/alert.service';
import { UiUtilsService } from '../services/ui/ui-utils.service';
import { RankingService } from '../services/ranking.service';
import { ConfigService } from '../services/config/config.service';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { urlVideoIncrustable } from '../shared/video-embed';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../modules/auth/services/auth.service';
import { RolificadorService } from '../modules/auth/services/rolificador.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  selector: 'app-herramientas',
  templateUrl: './herramientas.page.html',
  styleUrls: ['./herramientas.page.scss']
})
export class HerramientasPage implements OnInit, OnDestroy {
  concursos: Contest[] = [];
  private destroy$ = new Subject<void>();
  concursoSeleccionado: Contest | null = null;
  @ViewChild('fileInput', { static: true }) fileInput!: ElementRef;
  @ViewChild('folderInput', { static: false }) folderInput!: ElementRef;
  
  // Variables para el modal de Agregar Grabación
  isModalGrabacionOpen = false;
  anioActual = new Date().getFullYear();
  anioAnterior = this.anioActual - 1;
  urlInvalida = false;
  vistaPreviaUrl: SafeResourceUrl | null = null;
  grabacionData = {
    temporada: new Date().getFullYear(),
    url: ''
  };

  constructor(
    private router: Router,
    private contestService: ContestService,
    private categoryService: CategoryService,
    private sectionService: SectionService,
    private loadingService: LoadingService,
    private alertService: AlertService,
    private rankingService: RankingService,
    private config: ConfigService,
    private UIUtilsService: UiUtilsService,
    public auth: AuthService,
    public rolificador: RolificadorService,
    private sanitizer: DomSanitizer
  ) {}

  irALogOperaciones() {
    this.router.navigate(['/herramientas/log-operaciones']);
  }

  ngOnInit() {
    // Resetear el input de archivo
    if (this.fileInput && this.fileInput.nativeElement) {
      this.fileInput.nativeElement.value = '';
    }
    
    this.contestService.getAll<Contest>('per-page=1000').pipe(takeUntil(this.destroy$)).subscribe(data => {
      this.concursos = data.sort((a, b) => {
        const dateA = a.end_date ? new Date(a.end_date).getTime() : 0;
        const dateB = b.end_date ? new Date(b.end_date).getTime() : 0;
        return dateB - dateA;
      });
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  abrirBusquedaFotografias() {
    this.router.navigate(['/herramientas/busqueda-fotografias']);
  }

  cargarResultados() {
  }

  async onFileSelected(event: any) {
    await this.loadingService.present('Iniciando procesamiento...');
    
    const files: FileList = event.target.files;
    const inputElement = this.fileInput?.nativeElement;
    
    if (!files || files.length === 0) {
      this.loadingService.dismiss();
      return;
    }
    
    try {
      this.loadingService.present(`Analizando estructura (${files.length} archivos)...`);
      
      let estructura = '';
      Array.from(files).forEach(file => {
        const relativePath = (file as any).webkitRelativePath || file.name;
        estructura += '      ' + relativePath + '\n';
      });

      const directorios = new Set<string>();
      Array.from(files).forEach(file => {
        const relativePath = (file as any).webkitRelativePath || file.name;
        const partes = relativePath.split('/');
        for (let i = 1; i < partes.length; i++) {
          const dir = partes.slice(0, i).join('/');
          directorios.add(dir);
        }
      });
      directorios.forEach(dir => {
        estructura = '[DIR] ' + dir + '\n' + estructura;
      });

      this.loadingService.present('Cargando categorías y secciones...');
      let categorias: Category[] = [];
      let secciones: Section[] = [];
      
      try {
        categorias = await firstValueFrom(this.categoryService.getAll<Category>());
      } catch (err) {
        throw new Error('No se pudieron cargar las categorías del sistema');
      }
      
      try {
        secciones = await firstValueFrom(this.sectionService.getAll<Section>());
      } catch (err) {
        throw new Error('No se pudieron cargar las secciones del sistema');
      }

      if (!estructura || estructura.trim().length === 0) {
        throw new Error('No se pudo procesar la estructura del directorio');
      }

      this.loadingService.present('Preparando vista de validación...');
      
      await this.router.navigate(['/herramientas/carga-resultados'], { 
        state: { estructura, categorias, secciones } 
      });

      await new Promise(resolve => setTimeout(resolve, 100));
      this.loadingService.dismiss();
      
    } catch (error) {
      this.loadingService.dismiss();
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido al procesar el directorio';
      
      await this.UIUtilsService.mostrarAlert({
        header: 'Error',
        message: errorMessage
      })
      
    } finally {
      if (inputElement) {
        inputElement.value = '';
      }
    }
  }

  async descargarListado() {
    if (!this.concursoSeleccionado) return;
    const id = this.concursoSeleccionado.id;
    const url = `${this.config.nodeApiBaseUrl}contests/participants?id=${id}`;

    // Sin conexión: se informa antes de intentar pedir datos o el chunk de xlsx
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      await this.alertService.showError({
        header: 'Sin conexión',
        message: 'No hay conexión a internet. No se puede exportar el listado. Verificá tu conexión y volvé a intentarlo más tarde.'
      });
      return;
    }

    let response: any;
    try {
      const r = await axios.get(url);
      response = r.data;
    } catch (err) {
      const sinRespuesta = !!(err as any)?.isAxiosError && !(err as any)?.response;
      await this.alertService.showError({
        header: sinRespuesta ? 'Sin conexión' : 'Error',
        message: sinRespuesta
          ? 'No se pudo comunicar con el servidor. Verificá tu conexión y volvé a intentarlo más tarde.'
          : 'No se pudo obtener el listado de participantes. Volvé a intentarlo más tarde.'
      });
      return;
    }

    if (!response || !response.participants) return;

    // Carga bajo demanda de xlsx (solo al exportar)
    let XLSX: typeof import('xlsx');
    try {
      XLSX = await import('xlsx');
    } catch (err) {
      // ChunkLoadError / "Failed to fetch dynamically imported module": red caída o despliegue nuevo
      console.error('No se pudo cargar el módulo de exportación (xlsx)', err);
      await this.alertService.showError({
        header: 'Exportación no disponible',
        message: 'No se pudo cargar el módulo de exportación a Excel. Puede deberse a una falla de conexión o a una actualización de la aplicación. Recargá la página y volvé a intentarlo más tarde.'
      });
      return;
    }

    try {
      const data = response.participants.map(p => ({
        Nombre: p.name,
        Apellido: p.last_name,
        DNI: p.dni,
        Email: p.email,
        Categoria: p.category_name,
        "Fotoclub/Organización/Insitución": p.fotoclub_name
      }));
      const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
      // Ajustar el ancho de las columnas
      ws['!cols'] = [
        { wch: 20 }, // Nombre
        { wch: 20 }, // Apellido
        { wch: 15 }, // DNI
        { wch: 20 }, // Email
        { wch: 20 }, // Categoria
        { wch: 30 }  // Fotoclub/Organización/Insitución
      ];
      // NOTA: XLSX no soporta estilos de encabezado (color fondo/texto) en navegadores
      const wb: XLSX.WorkBook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Participantes');
      XLSX.writeFile(wb, `participantes_concurso_${id}.xlsx`);
    } catch (err) {
      console.error('Error al generar el archivo de participantes', err);
      await this.alertService.showError({
        header: 'Error',
        message: 'No se pudo generar el archivo Excel. Volvé a intentarlo más tarde.'
      });
    }
  }

  async recalcularRanking() {
    await this.loadingService.present('Recalculando ranking...');
    try {
      await firstValueFrom(this.rankingService.recalculateRanking());
      this.loadingService.dismiss();
      alert('Ranking recalculado correctamente.');
    } catch (error) {
      this.loadingService.dismiss();
      alert('Error al recalcular ranking.');
    }
  }

  async descargarCompiladoGanadoras() {
    await this.loadingService.present('Generando compilado...');
    try {
      const url = this.config.nodeApiBaseUrl + 'contest/compiled-winners';
      const r = (await axios.get(url)).data;
      this.loadingService.dismiss();
      if (r && r.success && r.download_url) {
        window.open(r.download_url, '_blank');
      } else {
        await this.UIUtilsService.mostrarAlert({
          header: 'Aviso',
          message: 'No se pudo obtener la URL de descarga.'
        })
      }
    } catch (err) {
      this.loadingService.dismiss();
      const msg = err && (err as any).error && (err as any).error.message ? (err as any).error.message : 'Error al generar el compilado.';
      await this.UIUtilsService.mostrarAlert({
        header: 'Error',
        message: msg
      })
    }
  }

  async onFolderSelected(event: any) {
    const files: FileList = event.target.files;
    
    if (!files || files.length === 0) {
      return;
    }

    // Mostrar loading
    await this.loadingService.present('Procesando directorio de fotos del año...');

    try {
      // Construir estructura de directorios y archivos
      const estructura: any = {
        raiz: '',
        directorios: {},
        archivos: []
      };

      // Obtener el nombre del directorio raíz
      const primerArchivo = files[0] as any;
      const rutaCompleta = primerArchivo.webkitRelativePath || primerArchivo.name;
      estructura.raiz = rutaCompleta.split('/')[0];

      // Procesar todos los archivos
      Array.from(files).forEach(file => {
        const relativePath = (file as any).webkitRelativePath || file.name;
        const partes = relativePath.split('/');
        
        // Eliminar el directorio raíz del path
        const pathSinRaiz = partes.slice(1);
        
        if (pathSinRaiz.length === 1) {
          // Archivo en la raíz
          estructura.archivos.push(file.name);
        } else {
          // Archivo en subdirectorio
          let dirActual = estructura.directorios;
          
          // Navegar/crear la estructura de directorios
          for (let i = 0; i < pathSinRaiz.length - 1; i++) {
            const nombreDir = pathSinRaiz[i];
            if (!dirActual[nombreDir]) {
              dirActual[nombreDir] = {
                archivos: [],
                subdirectorios: {}
              };
            }
            dirActual = dirActual[nombreDir].subdirectorios;
          }
          
          // Agregar el archivo al directorio correspondiente
          const nombreArchivo = pathSinRaiz[pathSinRaiz.length - 1];
          const dirPadre = pathSinRaiz.slice(0, -1);
          let dirDestino = estructura.directorios;
          
          for (const d of dirPadre) {
            dirDestino = dirDestino[d].subdirectorios;
          }
          
          const ultimoDir = dirPadre[dirPadre.length - 1];
          if (ultimoDir) {
            let temp = estructura.directorios;
            for (let i = 0; i < dirPadre.length - 1; i++) {
              temp = temp[dirPadre[i]].subdirectorios;
            }
            temp[ultimoDir].archivos.push(nombreArchivo);
          }
        }
      });

      // Enviar al endpoint
      this.loadingService.present('Enviando datos al servidor...');
      const url = `${this.config.nodeApiBaseUrl}foto-del-anio`;
      const response = (await axios.post(url, estructura)).data;
      
      this.loadingService.dismiss();

      // Mostrar resultado exitoso
      await this.UIUtilsService.mostrarAlert({
        header: 'Éxito',
        message: response?.message || 'La estructura de fotos del año se envió correctamente al servidor.'
      })

    } catch (error) {
      this.loadingService.dismiss();
      
      const data = (error as any)?.response?.data;
      const errorMessage = [data?.message, data?.error, ...(data?.errores ?? [])].filter(Boolean).join('. ')
        || 'Error al procesar o enviar la estructura de fotos del año.';
      
      await this.UIUtilsService.mostrarAlert({
        header: 'Error',
        message: errorMessage
      })
      
    } finally {
      // Resetear el input para permitir nueva selección
      if (this.folderInput && this.folderInput.nativeElement) {
        this.folderInput.nativeElement.value = '';
      }
    }
  }

  // Métodos para el modal de Agregar Grabación
  abrirModalAgregarGrabacion() {
    this.isModalGrabacionOpen = true;
    this.grabacionData = {
      temporada: this.anioActual,
      url: ''
    };
    this.urlInvalida = false;
    this.vistaPreviaUrl = null;
  }

  cerrarModalGrabacion() {
    this.isModalGrabacionOpen = false;
    this.grabacionData = {
      temporada: this.anioActual,
      url: ''
    };
    this.urlInvalida = false;
    this.vistaPreviaUrl = null;
  }

  validarUrl() {
    const url = this.grabacionData.url.trim();
    const embed = urlVideoIncrustable(url);
    this.vistaPreviaUrl = embed ? this.sanitizer.bypassSecurityTrustResourceUrl(embed) : null;
    
    if (url.length === 0) {
      this.urlInvalida = false;
      return;
    }
    
    try {
      const urlObj = new URL(url);
      this.urlInvalida = !(urlObj.protocol === 'http:' || urlObj.protocol === 'https:');
    } catch (e) {
      this.urlInvalida = true;
    }
  }

  async agregarGrabacion() {
    if (this.urlInvalida || !this.grabacionData.url) {
      return;
    }

    await this.loadingService.present('Agregando grabación...');

    try {
      const url = `${this.config.nodeApiBaseUrl}contest-record`;
      const body = {
        contest_id: 51,
        url: this.grabacionData.url.trim(),
        object: "Foto del Año",
        temporada: this.grabacionData.temporada,
        type: "FOTO_DEL_ANIO"
      };

      const response = (await axios.post(url, body)).data;
      
      this.loadingService.dismiss();

      await this.UIUtilsService.mostrarAlert({
        header: 'Éxito',
        message: 'La grabación se agregó correctamente.'
      })

      this.cerrarModalGrabacion();

    } catch (error) {
      this.loadingService.dismiss();
      
      const errorMessage = (error as any)?.response?.data?.message || 'Error al agregar la grabación.';
      
      await this.UIUtilsService.mostrarAlert({
        header: 'Error',
        message: errorMessage
      })
    }
  }
}
