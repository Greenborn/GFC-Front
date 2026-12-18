# Propuestas de mejoras de rendimiento

Documento de propuestas pendientes de decisión/implementación. Las medidas ya aplicadas (carga diferida de rutas, `xlsx` dinámico, etc.) no se listan aquí.

Estado de cada propuesta: **Pendiente**.

---

## 1. Detección de cambios: `OnPush` en componentes

**Estado:** Pendiente
**Impacto estimado:** Medio (sobre todo en listas largas y en pantallas con muchos eventos).
**Riesgo:** Medio (si un componente muta datos sin notificar, la vista dejará de actualizarse).

### Situación actual
- Solo `src/app/components/table-editor/table-editor.component.ts` usa `ChangeDetectionStrategy.OnPush`.
- El resto de los ~158 componentes usan la detección por defecto, que revisa todo el árbol en cada evento (clic, scroll, timers, peticiones HTTP).

### Propuesta
1. Empezar por componentes hoja y presentacionales: tarjetas de fotografías, filas de tablas, `btn-post`, `btn-sort`, `th-sort`, `gfc-img`, `usuario-img`.
2. Después, las páginas de listado (fotografías, concursos, usuarios, fotoclubes, log de operaciones).
3. Para cada componente:
   - Agregar `changeDetection: ChangeDetectionStrategy.OnPush`.
   - Pasar los datos por `@Input()` y actualizar siempre con nuevas referencias (no mutar arrays/objetos en sitio).
   - Para cambios asíncronos sin `async` pipe, usar `ChangeDetectorRef.markForCheck()`.
4. Probar cada página tras el cambio (filtros, paginación, orden, modales, formularios).

### Criterio de aceptación
- Ninguna vista queda desactualizada tras una acción del usuario.
- Menos ciclos de detección en el perfil de Angular DevTools al hacer scroll y al escribir en filtros.

---

## 2. Listas: `track` en todos los `@for` / `*ngFor`

**Estado:** Pendiente
**Impacto estimado:** Medio (evita recrear el DOM al actualizar listas grandes).
**Riesgo:** Bajo.

### Situación actual
- Hay ~94 usos de `@for` / `*ngFor` en los templates.
- Muy pocos declaran `track`; sin él Angular compara por identidad de objeto y recrea nodos cuando la lista se recarga desde el servidor.

### Propuesta
1. Buscar todos los `@for` sin `track` y las directivas `*ngFor` sin `trackBy`.
2. Usar una clave estable, por ejemplo: `@for (foto of fotos; track foto.id)`.
3. Priorizar listas que se recargan con frecuencia: resultados de búsqueda de fotografías, concursos, usuarios, participantes, log de operaciones.
4. Donde no exista un identificador único, usar `track $index` solo si la lista nunca se reordena.

### Criterio de aceptación
- Todos los `@for` tienen `track` con clave estable.
- Al recargar resultados, el scroll y el foco no saltan.

---

## 3. Suscripciones y limpieza de recursos

**Estado:** Pendiente
**Impacto estimado:** Medio (memoria y peticiones/eventos que siguen activos tras navegar).
**Riesgo:** Medio (requiere revisar cada caso).

### Situación actual
- ~163 llamadas a `.subscribe(` en `src/app`.
- Solo 17 componentes implementan `ngOnDestroy`.
- Hay `setInterval` / `setTimeout` en varios archivos sin certeza de que se limpien al salir de la vista.

### Propuesta
1. Auditar cada `.subscribe(` y clasificarla:
   - Peticiones HTTP que completan solas: no requieren acción, pero conviene `take(1)` o similar para claridad.
   - Observables largos (`Router.events`, `fromEvent`, `ActivatedRoute.params`, `valueChanges`, WebSocket): deben cancelarse.
2. Usar `takeUntilDestroyed()` (de `@angular/core/rxjs-interop`) en el constructor o en `inject(DestroyRef)`, o bien el pipe `async` en la plantilla.
3. Revisar todos los `setInterval`/`setTimeout` y limpiarlos en `ngOnDestroy`.
4. Revisar listeners globales (`window`, `document`) agregados con `addEventListener` y eliminarlos al destruir.

### Criterio de aceptación
- Al navegar entre páginas repetidamente, el uso de memoria (heap snapshot) no crece de forma sostenida.
- No quedan timers activos de vistas ya destruidas.

---

## 4. Zone.js: evaluar `provideZonelessChangeDetection()`

**Estado:** Pendiente (requiere prueba en rama)
**Impacto estimado:** Medio a alto en tiempo de ejecución y tamaño de bundle (Zone.js pesa y añade overhead a cada evento asíncrono).
**Riesgo:** Alto (puede romper dependencias que confían en Zone.js).

### Situación actual
- `src/main.ts` usa `provideZoneChangeDetection()`.
- `src/zone-flags.ts` desactiva Zone en Web Components (`__Zone_disable_customElements`).
- `zone.js` está en las dependencias y en `polyfills.ts`.

### Propuesta
1. Crear una rama de prueba.
2. Reemplazar `provideZoneChangeDetection()` por `provideZonelessChangeDetection()` y quitar `zone.js` de `polyfills.ts` y `angular.json`.
3. Verificar en cada pantalla que las actualizaciones ocurren tras:
   - Peticiones HTTP (interceptores de `@greenborn/angular-greenborn-sso-front` y axios).
   - `setTimeout` / Promesas.
   - Eventos de `input`, `click`, `scroll` y `ngModel`.
   - Modales de Bootstrap y componentes de terceros (`angular-greenborn-image-detail`, `xlsx`).
4. Si las actualizaciones fallan en algún caso, usar `ChangeDetectorRef.markForCheck()` o signals en esos componentes.
5. Decidir según los resultados; si el riesgo es alto, mantener Zone.js y aplicar solo `OnPush` (punto 1).

### Criterio de aceptación
- Todas las pantallas se comportan igual que con Zone.js.
- Bundle inicial y tiempo de interacción medidos antes y después.

---

## Notas de medición (pendientes para todas las propuestas)

- Medir antes y después con Lighthouse (móvil, throttling 4x CPU) y con Angular DevTools (perfil de detección de cambios).
- Revisar el tamaño de los chunks con `ng build --configuration production --stats-json`.
