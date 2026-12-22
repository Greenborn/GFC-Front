import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import axios from 'axios';
import { AuthService } from 'src/app/modules/auth/services/auth.service';
import { RolificadorService } from 'src/app/modules/auth/services/rolificador.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FotoDelAnio } from 'src/app/models/foto-del-anio.model';
import { ConfigService } from 'src/app/services/config/config.service';
import { UiUtilsService } from 'src/app/services/ui/ui-utils.service';
import { VerFotografiasComponent } from '../concurso-detail/ver-fotografias/ver-fotografias.component';
import { SlidesComponent } from 'src/app/shared/slides/slides.component';
import { urlVideoIncrustable } from 'src/app/shared/video-embed';

type FotoTarjeta = FotoDelAnio & { distinciones: string[] };

type FotoEdicion = Pick<FotoDelAnio, 'id' | 'nombre_obra' | 'nombre_autor' | 'url_imagen'> & {
  titulo: string;
  eleccion_jurado: boolean;
  eleccion_publico: boolean;
};

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, SlidesComponent],
  selector: 'app-fotos-anio-card',
  templateUrl: './fotos-anio-card.component.html',
  styleUrls: ['./fotos-anio-card.component.scss']
})
export class FotosAnioCardComponent implements OnChanges {
  @Input() fotos: FotoDelAnio[] = [];
  @Input() temporada: number = 0;
  @Input() url_grabacion: string | null = null;

  fotosTarjeta: FotoTarjeta[] = [];
  videoUrl: SafeResourceUrl | null = null;
  grabacionAbierta = false;

  /** Las temporadas anteriores quedaron cerradas (el backend también las rechaza). */
  readonly primeraTemporadaEditable = 2026;
  edicion: FotoEdicion[] | null = null;
  videoEditado = '';
  vistaPrevia: SafeResourceUrl | null = null;
  guardando = false;
  errorEdicion = '';

  slideOpts = {
    initialSlide: 0,
    speed: 400,
    slidesPerView: 1,
    slidesPerViewTablet: 3,
    slidesPerViewDesktop: 3,
    autoplay: {
      delay: 5000
    }
  };

  constructor(
    public configService: ConfigService,
    private UIUtilsService: UiUtilsService,
    private sanitizer: DomSanitizer,
    public auth: AuthService,
    public rolificador: RolificadorService
  ) {}

  ngOnChanges() {
    const embed = urlVideoIncrustable(this.url_grabacion);
    this.videoUrl = embed ? this.sanitizer.bypassSecurityTrustResourceUrl(embed) : null;
    if (!this.url_grabacion) this.grabacionAbierta = false;
    this.fotosTarjeta = this.unificarElecciones(this.fotos || []);
    // Si la unificación deja menos fotos que columnas, se reparten el ancho disponible
    const unificadas = this.fotosTarjeta.length < (this.fotos?.length || 0);
    const columnas = unificadas ? Math.min(3, this.fotosTarjeta.length) : 3;
    this.slideOpts = { ...this.slideOpts, slidesPerViewTablet: columnas, slidesPerViewDesktop: columnas };
  }

  /**
   * Si la Fotografía del Año general (no la de una categoría) es la misma para jurado y público,
   * se muestra una sola vez. Los premios por categoría no se unifican aunque repitan foto.
   */
  private unificarElecciones(fotos: FotoDelAnio[]): FotoTarjeta[] {
    const tarjetas: FotoTarjeta[] = [];
    const generales = new Map<number, FotoTarjeta>();

    for (const foto of fotos) {
      const esGeneral = foto.puesto.startsWith('Fotografía del Año - ');
      const previa = esGeneral ? generales.get(foto.id_foto) : undefined;
      if (previa) {
        previa.distinciones.push(foto.puesto);
        previa.puesto += ` y ${foto.puesto.split(' - ').pop()}`;
        continue;
      }
      const tarjeta = { ...foto, distinciones: [foto.puesto] };
      if (esGeneral) generales.set(foto.id_foto, tarjeta);
      tarjetas.push(tarjeta);
    }
    return tarjetas;
  }

  abrirEdicion() {
    this.edicion = this.fotos.map(foto => ({
      id: foto.id,
      nombre_obra: foto.nombre_obra,
      nombre_autor: foto.nombre_autor,
      url_imagen: foto.url_imagen,
      titulo: foto.puesto.replace(/ - Elección (Jurado|Público)( y Elección Público)?$/, ''),
      eleccion_jurado: foto.puesto.includes('Elección Jurado'),
      eleccion_publico: foto.puesto.includes('Elección Público')
    }));
    this.videoEditado = this.url_grabacion || '';
    this.errorEdicion = '';
    this.previsualizarVideo();
  }

  cerrarEdicion() {
    this.edicion = null;
  }

  mover(indice: number, paso: -1 | 1) {
    const destino = indice + paso;
    if (!this.edicion || destino < 0 || destino >= this.edicion.length) return;
    [this.edicion[indice], this.edicion[destino]] = [this.edicion[destino], this.edicion[indice]];
  }

  previsualizarVideo() {
    const embed = urlVideoIncrustable(this.videoEditado.trim());
    this.vistaPrevia = embed ? this.sanitizer.bypassSecurityTrustResourceUrl(embed) : null;
  }

  get videoInvalido(): boolean {
    const url = this.videoEditado.trim();
    return !!url && !/^https?:\/\/\S+$/i.test(url);
  }

  async guardarEdicion() {
    if (!this.edicion || this.guardando || this.videoInvalido) return;
    this.guardando = true;
    this.errorEdicion = '';
    try {
      const { data } = (await axios.put(`${this.configService.nodeApiBaseUrl}foto-del-anio/${this.temporada}`, {
        items: this.edicion.map(({ id, eleccion_jurado, eleccion_publico }) => ({ id, eleccion_jurado, eleccion_publico })),
        url_grabacion: this.videoEditado.trim()
      })).data;
      this.fotos = data.items;
      this.url_grabacion = data.url_grabacion;
      this.ngOnChanges();
      this.cerrarEdicion();
    } catch (error: any) {
      this.errorEdicion = error?.response?.data?.message || 'No se pudieron guardar los cambios.';
    } finally {
      this.guardando = false;
    }
  }

  async copiarEnlace() {
    let message = 'Enlace del video copiado';
    try {
      await navigator.clipboard.writeText(this.url_grabacion!);
    } catch {
      message = 'No se pudo copiar el enlace';
    }
    await this.UIUtilsService.mostrarToast(undefined, { message, duration: 2000, position: 'bottom', color: 'dark' });
  }

  getImageUrl(url: string): string {
    if (!url) return '';
    return this.configService.imageUrl(url) || '';
  }

  onImageError(event: Event) {
    const target = event.target as HTMLImageElement;
    target.src = '../../../assets/no-pictures.png';
  }

  abrirFotoDetalle(index: number) {
    // Convertir las fotos del año al formato esperado por VerFotografiasComponent
    const fotosFormateadas = this.fotosTarjeta.map(foto => ({
      image: {
        id: foto.id_foto,
        title: foto.nombre_obra,
        url: foto.url_imagen,
        thumbnail: foto.url_imagen,
        code: `FOTO-${this.temporada}-${foto.orden}`,
        profile: {
          name: foto.nombre_autor.split(' ')[0] || foto.nombre_autor,
          last_name: foto.nombre_autor.split(' ').slice(1).join(' ') || ''
        }
      },
      section: null,
      metric: {
        prize: foto.puesto
      }
    }));

    this.UIUtilsService.mostrarModal(
      VerFotografiasComponent, 
      { 
        index, 
        all_data: fotosFormateadas, 
        open: false // false porque ya están finalizadas
      }, 
      true
    );
  }
}
