import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FotoDelAnio } from 'src/app/models/foto-del-anio.model';
import { ConfigService } from 'src/app/services/config/config.service';
import { UiUtilsService } from 'src/app/services/ui/ui-utils.service';
import { VerFotografiasComponent } from '../concurso-detail/ver-fotografias/ver-fotografias.component';
import { SlidesComponent } from 'src/app/shared/slides/slides.component';
import { urlVideoIncrustable } from 'src/app/shared/video-embed';

type FotoTarjeta = FotoDelAnio & { distinciones: string[] };

@Component({
  standalone: true,
  imports: [CommonModule, SlidesComponent],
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
    private sanitizer: DomSanitizer
  ) {}

  ngOnChanges() {
    const embed = urlVideoIncrustable(this.url_grabacion);
    this.videoUrl = embed ? this.sanitizer.bypassSecurityTrustResourceUrl(embed) : null;
    this.fotosTarjeta = this.unificarElecciones(this.fotos || []);
    // Si la unificación deja menos fotos que columnas, se reparten el ancho disponible
    const unificadas = this.fotosTarjeta.length < (this.fotos?.length || 0);
    const columnas = unificadas ? Math.min(3, this.fotosTarjeta.length) : 3;
    this.slideOpts = { ...this.slideOpts, slidesPerViewTablet: columnas, slidesPerViewDesktop: columnas };
  }

  /**
   * Cuando el jurado (orden 1) y el público (orden 2) eligen la misma foto, se muestra una sola vez.
   * Los demás premios no se unifican aunque repitan foto.
   */
  private unificarElecciones(fotos: FotoDelAnio[]): FotoTarjeta[] {
    const jurado = fotos.find(f => f.orden === 1);
    const publico = fotos.find(f => f.orden === 2);
    const coinciden = !!jurado && !!publico && jurado.id_foto === publico.id_foto;

    return fotos
      .filter(f => !(coinciden && f === publico))
      .map(f => coinciden && f === jurado
        ? {
            ...f,
            puesto: `${jurado!.puesto} y ${publico!.puesto.split(' - ').pop()}`,
            distinciones: [jurado!.puesto, publico!.puesto]
          }
        : { ...f, distinciones: [f.puesto] });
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
