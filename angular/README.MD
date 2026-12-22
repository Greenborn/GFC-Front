# Grupo Fotográfico Centro - Frontend

Aplicación web frontend para la gestión de concursos fotográficos del Grupo Fotográfico Centro. Desarrollada con **Angular 21** y **Bootstrap 5**.

## Descripción

Esta aplicación permite la gestión completa de concursos fotográficos, incluyendo:
- Gestión de concursos y participantes
- Sistema de inscripciones y juzgamiento
- Administración de usuarios y organizaciones
- Galería de fotografías con búsqueda
- Sistema de notificaciones
- Panel de administración
- PWA con service worker

## Tecnologías

- **Framework**: Angular 21.2.18 (Standalone Components)
- **UI Framework**: Bootstrap 5.3.3 + Bootstrap Icons
- **Lenguaje**: TypeScript ~5.9.3
- **Estado**: RxJS 7.5.0 (BehaviorSubject, Subjects)
- **HTTP Client**: Axios 1.18.1
- **Build Tool**: Angular CLI 21.2.19
- **PWA**: @angular/service-worker
- **Linting**: ESLint + Angular ESLint 21.4.0

## Instalación

### Prerrequisitos
- Node.js (versión 18 o superior)
- npm

### Pasos de instalación

1. **Clonar el repositorio**
```bash
git clone [URL_DEL_REPOSITORIO]
cd GFC-Front/angular
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar variables de entorno**
```bash
# Copiar y editar archivo de configuración
cp config.env .env
# Editar .env según tu entorno
```

4. **Ejecutar en modo desarrollo**
```bash
npm start
```

La aplicación estará disponible en `http://localhost:4200`

## Scripts disponibles

```bash
# Generar variables de entorno desde .env
npm run generate-env

# Desarrollo
npm start                    # Inicia el servidor de desarrollo

# Build producción
npm run build               # Construye para producción y genera .zip

# Linting
npm run lint                # Ejecuta ESLint

# Actualizar versión
npm run update-version      # Actualiza versión en package.json y environments
```

## Estructura del Proyecto

```
angular/src/
├── app/
│   ├── concursos/           # Gestión de concursos
│   │   ├── concurso-detail/ # Detalle con tabs (info, participantes, fotos)
│   │   ├── concurso-post/   # Crear/editar concurso
│   │   ├── ranking/         # Ranking de participantes
│   │   ├── secciones-abm/   # ABM de secciones
│   │   ├── metricas-abm/    # ABM de métricas
│   │   └── fotos-anio-card/ # Card de foto del año
│   ├── usuario/             # Perfiles y ABM de usuarios
│   ├── modules/auth/        # Autenticación (login, SSO, password recovery)
│   ├── shared/              # Componentes reutilizables
│   ├── services/            # Servicios (API, UI, config)
│   ├── models/              # Interfaces TypeScript
│   ├── nav/                 # Navbar y Sidebar
│   ├── info-centro/         # Página principal del centro
│   ├── fotoclubs-abm/       # ABM de organizaciones
│   ├── herramientas/        # Búsqueda de fotos, carga de resultados
│   ├── notificaciones/      # Centro de notificaciones
│   ├── condiciones-servicio/   # Términos legales
│   └── politica-privacidad/    # Política de privacidad
├── assets/                  # Recursos estáticos (iconos, imágenes)
├── environments/            # Configuración de entorno (auto-generado)
└── theme/                   # Variables CSS y estilos globales
```

## Documentación

La documentación completa del proyecto se encuentra en el directorio `documentacion/`:

- [Arquitectura](../documentacion/arquitectura.md) - Descripción de la arquitectura del sistema
- [Componentes](../documentacion/componentes.md) - Documentación de todos los componentes
- [Rutas](../documentacion/rutas.md) - Mapeo completo de rutas y navegación
- [Servicios](../documentacion/servicios.md) - Documentación de servicios y APIs
- [Modelos](../documentacion/modelos.md) - Definición de modelos de datos

## Configuración

### Variables de Entorno

Las variables de entorno se configuran en `config.env` (equipo) o `.env` (personal):

```bash
API_BASE_URL=https://gfc.prod-api.greenborn.com.ar/
IMAGES_BASE_URL=https://assets.prod-gfc.greenborn.com.ar
NODE_API_BASE_URL=https://gfc.api2.greenborn.com.ar/api/
LOGIN_ACTION=login
APP_NAME=app_gfc_prod-
APP_VERSION=1.21.13
```

## Build para Producción

```bash
npm run build
# Genera build/ + gfc_build.zip
```

## Contribución

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## Licencia

MIT

## Autores

- **Greenborn** - *Desarrollo inicial* - [Greenborn](https://greenborn.com.ar)

## Soporte

Para soporte técnico o consultas, contactar a través de:
- Sitio web: [https://greenborn.com.ar](https://greenborn.com.ar)

---

## Change Log

### **1.21.13** (Diciembre de 2026)

- Mejora (Backend): las fotografías del año de temporadas anteriores siguen visibles al cargar un año nuevo; cada temporada tiene su propia sección.
- Mejora (Backend): la carga de fotografías del año acepta la carpeta con subdirectorios y también las fotos de categoría sueltas.
- Mejora (Frontend): si la Fotografía del Año del jurado y del público coinciden, se muestra una sola vez con ambas distinciones.
- Mejora (Frontend): las fotografías del año se muestran enteras, sin recortes ni texto encima, con las distinciones, el título y el autor en un pie debajo.
- Nuevo: los administradores pueden editar las fotografías del año desde 2026 (orden, elección del jurado y del público, y video).
- Mejora (Frontend): la grabación del juzgamiento se ve en un colapsable «Grabación», con video incrustado y opción de copiar el enlace; el formulario de carga muestra una vista previa.
- Fix (Frontend): el botón de inicio de sesión solo se habilita con usuario y contraseña, y los errores se informan con mensajes claros.
- Seguridad (Frontend): se dejan de escribir las credenciales y el token en la consola del navegador.



### **1.21.12** (Diciembre de 2026)

- Mejora (Frontend): rendimiento en todos los dispositivos. Las rutas se cargan bajo demanda y se eliminó la precarga global; ahora solo se precargan en segundo plano las secciones más usadas (concursos y búsqueda de fotografías), sin hacerlo si el usuario tiene ahorro de datos o la conexión es muy lenta.
- Mejora (Frontend): la librería de Excel se descarga solo al exportar el listado de participantes, reduciendo el peso de la carga inicial de la sección de herramientas.
- Mejora (Frontend): la exportación a Excel informa al usuario si no hay conexión, si falla la carga del módulo de exportación o si falla la petición, indicando que reintente más tarde.
- Documentación: se agregan las propuestas pendientes de mejora de rendimiento en `documentacion/propuestas-mejoras-rendimiento.md`.



### **1.21.11** (Noviembre de 2026)

- Mejora (Frontend): la descarga individual de una fotografía ahora usa el nombre `[título] - [sección] - [autor] - [fotoclub] - [premio].jpeg`, omitiendo los datos faltantes y eliminando caracteres no permitidos en Windows.
- Mejora (Frontend): rediseño y ampliación de la Política de Privacidad y las Condiciones de Servicio.
- Cambio (Frontend): los enlaces legales del pie de página quedan ocultos temporalmente hasta finalizar los trámites; las rutas siguen accesibles por URL.


### **1.21.10** (Noviembre de 2026)

- Fix (Backend): la descarga de fotos de un concurso aún no juzgado pero ya cerrado (fecha de cierre pasada) ahora reutiliza el ZIP ya generado en disco en lugar de regenerarlo en cada solicitud. Solo los concursos todavía abiertos siguen regenerando el archivo.

### **1.21.9** (Octubre de 2026)

- Feature: la descarga de fotografías de un concurso juzgado ahora organiza las imágenes dentro de `Categoria/Seccion/<premio>/` (o `<posición>` en concursos de orden de mérito), dejando sueltas las imágenes sin juzgar. El ZIP juzgado se nombra `concurso_<id>_judged.zip`, se reutiliza si ya existe y se invalida al rejuzgar o recargar resultados.
- Feature: si el ZIP debe generarse, la descarga muestra una barra de progreso con las fases de copiado y compresión. Backend: nuevos endpoints de progreso (`GET /contest/compressed-photos/progress`) y generación asíncrona. El directorio temporal del concurso se elimina al finalizar.

### **1.21.8** (Octubre de 2026)



### **1.21.7** (Octubre de 2026)



### **1.21.6** (Octubre de 2026)



### **1.21.5** (Octubre de 2026)



### **1.21.4** (Octubre de 2026)



### **1.21.3** (Octubre de 2026)

- Feature: el panel de filtros de fotografías (dentro del detalle de un concurso) suma un filtro por "Fotoclub / Institución", con las opciones calculadas a partir de los fotoclubs de los concursantes inscriptos en el concurso. Se oculta para concursantes antes de que el concurso esté juzgado, igual que el filtro de autor. Backend: nuevo `filter[fotoclub_id]` en `GET /contest-result`.


### **1.21.2** (Octubre de 2026)

- Feature: completa la modalidad de calificación "Orden de mérito" (`contest.scoring_mode`, agregado previamente) con el flujo de carga de resultados: el diálogo "Puntuar" muestra un campo numérico de posición en vez del combo de premios, la carga masiva de resultados por selección de directorio acepta carpetas numeradas en el 4º nivel en vez de nombres de premio (`contest_result.position`), y el filtro/orden de la grilla de fotografías suma la opción "Posición" (ascendente = posición 1 primero, la más valiosa), ocultando el filtro de "Premios" para estos concursos.
- Fix: el diálogo "Puntuar" (asignación de premio) fallaba silenciosamente al editar una foto ya puntuada porque el backend no tenía la ruta `PUT /metric/:id` que el frontend invocaba; se agregó la ruta faltante. De paso, se generalizó `PUT /contest-result/:id` para que también permita reasignar la sección de una fotografía (uso pre-existente del frontend que tampoco tenía ruta).

### **1.21.1** (Octubre de 2026)

- Fix: `VersionCheckService` no recargaba la app cuando la pestaña quedaba oculta (cambio de pestaña/minimizado) tras detectar una nueva versión en producción, por una condición en el listener de `visibilitychange` que impedía disparar el chequeo en ese momento. Ahora se chequea en ambas direcciones del cambio de visibilidad, permitiendo la actualización silenciosa cuando el usuario no está mirando la pestaña.

### **1.21.0** (Octubre de 2026)

- Feature: en el formulario de edición de concursos, los administradores ahora pueden subir un listado de participantes autorizados (CSV, XLSX o PDF) con apellido, nombre, DNI (único campo obligatorio), fecha de nacimiento, facultad y disciplina. El archivo se parsea en el backend y se muestra una vista previa en un modal antes de confirmar la importación (que reemplaza por completo el listado anterior del concurso). En el listado de concursantes del detalle del concurso se muestra un badge "No habilitado" para los inscriptos cuyo DNI (comparado sin puntos) no figure en el padrón cargado.

### **1.20.72** / **1.20.71** (Octubre de 2026)

- Bumps de versión generados automáticamente por `deploy.sh` en el servidor de PRD (sin cambios de código propios); absorbidos por el merge con 1.21.x.


### **1.20.70** (Octubre de 2026)



### **1.20.69** (Octubre de 2026)



### **1.20.68** (Octubre de 2026)



### **1.20.67** (Agosto de 2026)



### **1.20.66** (Agosto de 2026)



### **1.20.65** (Agosto de 2026)

- Fix: el footer fijo del modal de subir fotografía dependía del selector CSS `:has()`, no soportado en navegadores mobile viejos (ej. Samsung Internet), por lo que el botón "Guardar" seguía invisible y el modal no tenía forma de cerrarse en esos dispositivos. Se reemplazó por una clase explícita (`image-post-dialog`) sin esa dependencia.

### **1.20.64** (Agosto de 2026)

- Fix: en el modal de subir fotografía a un concurso, el botón "Guardar" queda ahora en un footer fijo siempre visible (antes podía quedar fuera de pantalla en mobile al mostrarse la vista previa de la imagen seleccionada).

### **1.20.63** (Agosto de 2026)



### **1.20.62** (Agosto de 2026)



### **1.20.61** (Agosto de 2026)



### **1.20.60** (Agosto de 2026)



### **1.20.59** (Agosto de 2026)



### **1.20.58** (Agosto de 2026)



### **1.20.57** (Agosto de 2026)



### **1.19.57** (Agosto de 2026)



### **1.19.56** (Agosto de 2026)



### **1.19.55** (Agosto de 2026)

- Eliminada la consulta de jueces del listado de concursos (`/#/concursos`). El acceso a juzgamiento queda solo dentro del detalle del concurso
- Corregido envío de `unique_id` de sesión en `ContestJudgeService` para las consultas por `contest_id`

### **1.19.54** (Agosto de 2026)

- Script de actualización de versión (`scripts/bump-version.js`) que sincroniza `package.json`, README, `.env` y `environment*.ts`
- Corregido número de versión mostrado en el menú (APP_VERSION desactualizado en `.env`)

### **1.19.53** (Julio 2026)

- Agregado botón de cámara en avatar del topbar y sidebar para cambiar foto de perfil
- Modal selector de imagen con preview, cámara web en desktop y captura nativa en mobile

### **1.19.51** (Julio 2026)

### **1.19.50** (Julio 2026)
- Refactor a standalone components (sin NgModules)
- Migración de Ionic 6 a Bootstrap 5
- Angular 12 → Angular 21
- TypeScript 4.2.4 → 5.9.3
- Nuevo sistema de autenticación SSO
- PWA con service worker
- Ranking con detalle modal
- Búsqueda de fotografías
- Carga de resultados desde Excel
- Tema oscuro/claro con transiciones suaves

### **1.10.16** (Octubre 2025)
- Actualización de dependencias críticas
- Mejoras en la seguridad del sistema
- Optimizaciones de rendimiento
- Correcciones de bugs menores

### **1.1.31**
- Edición de campo fotoclub / organización nuevamente funcional
- Se corrige ancho de selectores de filtros en vista de fotografías

### **1.1.29**
- Solución a error que impedía la actualización del perfil personal
- Mejoras en mensajes de error
- Correcciones en formularios de edición

### **1.1.26**
- Se corrige bug por el cual se mostraba botón de inscripción en concursos cerrados
- Se corrige bug que excluía algunos resultados de los filtros

### **1.1.24**
- Se modifica visibilidad de botón de galería de imágenes en listado de concursantes

### **1.1.23**
- Modificación en visibilidad de nombre de concursante

### **1.1.22**
- Bug resuelto: Cuando un concurso está abierto no se muestra nombre de autor

### **1.1.21**
- En vista de detalle de imagen, se mueve de posición botón de cerrar modal

### **1.1.20**
- Se quita margen excesivo en móviles
- Se cambia título de modal de detalle de imagen a uno genérico

### **1.1.19**
- Mejora en visualización de galería: se limita ancho máximo de textos
- Mejora en vista de detalle de imagen, se cambia los controles de navegación

### **1.1.18**
- Se arregla visualización de detalle de imagen en desktop
- Se arregla definición de horario al definir o modificar un concurso

### **1.1.17**
- Se soluciona bug que cerraba sesión en vista móvil al querer editar perfil
- Se mejora presentación de galería

### **1.1.16**
- Mejora en vista de detalles de fotografía

### **1.1.15**
- Vista de fotografías en formato galería

### **1.0.15**
- Orden alfabético en selector de organizaciones
- Modificación de etiqueta de selector de organización
- Corrección en textos de botones de selectores
- Corrección a error en botonera de acciones sobre fotografías

### **1.0.13**
- Corrección lang
- Se aumenta límite de tamaño de fotografías

### **1.0.12**
- Se formatean fechas de concurso para asegurarse de que siempre se vea en el formato correcto

### **1.0.2**
- Se agrega botón para descarga de archivo comprimido de fotografías
