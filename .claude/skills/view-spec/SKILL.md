---
name: view-spec
description: Genera el documento *-view-spec.md para una vista de webapp-cae-frontend-mock. Úsalo cuando el usuario diga "crea el spec de API de", "genera el view-spec de", "documenta los endpoints de", "qué APIs necesita la página", o cuando se identifique que una vista implementada no tiene su spec de API. Lee los componentes de la vista y los OpenAPI del arquitecto, mapea cada componente y acción a su endpoint, e identifica GAPs con contratos propuestos y ejemplos.
---

# View Spec — Generador de specs de API por vista

Genera un documento `*-view-spec.md` exhaustivo para una vista de `webapp-cae-frontend-mock`,
mapeando cada componente visible y cada acción disponible al endpoint que lo alimenta,
e identificando GAPs frente a los specs OpenAPI del arquitecto.

## Contexto del proyecto

- **Repo:** `/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/repos/webapp-cae-frontend-mock`
- **Specs OpenAPI del arquitecto (dominio documents/suppliers):**
  - `/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/paquete/assets/api-pablo/api-spec/OpenAPI-arquitectura/openapi-documents-api.yaml`
  - `/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/paquete/assets/api-pablo/api-spec/OpenAPI-arquitectura/openapi-suppliers-api.yaml`
  - (Movidos a este subdirectorio el 2026-07-01; antes vivían sueltos en `api-spec/`. Si al
    invocar el skill no aparecen ahí, ejecutar `find` sobre `api-spec/` antes de asumir la ruta.)
- **Otros specs OpenAPI reales publicados (usar cuando la vista/componente no vive en el dominio documents/suppliers)**:
  - `/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/paquete/docs-release/openapi/ws-cae-core-api-openapi.yaml`
  - `/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/paquete/docs-release/openapi/ws-cae-nova-integration-api-openapi.yaml`
  - Antes de asumir que algo es un GAP nuevo, comprueba primero si el flujo real pasa por uno de
    estos servicios (ej. notificaciones → `ws-cae-core-api`, no `documents-api`/`suppliers-api`).
    En cada caso, **hay una única API real para ese dominio** — no se inventan contratos
    alternativos ni se compara contra las dos APIs de Pablo si el componente no vive ahí.
- **Docs de GAPs existentes** (para no duplicar):
  - `paquete/assets/api-pablo/api-spec/dashboard-api-requirements.md`
  - `paquete/assets/api-pablo/api-spec/centro-documentacion-api-requirements.md`
  - `paquete/assets/api-pablo/api-spec/matriz-normativa-view-spec.md`
  - `paquete/assets/api-pablo/api-spec/tipos-documento-view-spec.md`
- **Destino del archivo generado:** `paquete/assets/api-pablo/api-spec/{vista}-view-spec.md`
- **Flujo arquitectónico:** `frontend → ws-cae-bff → ws-cae-documents-api / ws-cae-oracle-integration-api`. El BFF agrega y traduce. El frontend no conoce tablas Oracle.
- **Roles del sistema:** `cae-admin` (escritura + administración) · `cae-equipo-prl` (solo lectura)
- **Decisiones arquitectónicas confirmadas — fuente de verdad por encima de cualquier spec**:
  - `/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/CLAUDE.md` → bloque
    "Decisiones arquitectónicas confirmadas"
  - `/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/.claude/rules/architecture.md`
  - Si un spec OpenAPI (de Pablo o real) contradice una decisión ya confirmada ahí (ej. un header
    de autenticación ya retirado, un servicio ya descartado), **el spec está desactualizado, no es
    una alternativa vigente ni una pregunta abierta**. Se documenta como nota/observación de
    "spec desactualizado" — nunca en la lista de GAPs ni en "Preguntas pendientes para el
    arquitecto". Ver Paso 2.5.

## Cuándo se invoca

El usuario pasa el nombre de la vista como argumento, p.ej.:
- `/view-spec GestorDocumentos`
- `/view-spec Proveedores`
- `/view-spec EscenariosCae`

## Proceso

### Paso 1 — Localizar los archivos de la vista

Busca en `src/modules/` el `*Page.tsx` de la vista y todos los componentes que usa
(`*Table.tsx`, `*Tab.tsx`, `*Feed.tsx`, `*Panel.tsx`, `*Card.tsx`, etc.).
Lee cada archivo **completo**. Presta atención a:

- Interfaces TypeScript — cada campo es un dato que la vista necesita de la API
- Props de los componentes — revelan qué reciben y qué callbacks exponen
- Filtros y parámetros de búsqueda — cada filtro es un query param del endpoint
- Acciones (botones, toggles, dialogs de confirmación) — cada acción es una operación API
- Comentarios `// TODO: reemplazar con useQuery` — marcan el punto de conexión BFF
- Mock data hardcodeada — el `shape` del mock es el contrato esperado del endpoint

### Paso 2 — Leer los specs OpenAPI

Lee **completos** los dos YAMLs. Para cada operación que la vista necesita:
1. Busca el `operationId` o el `path` más probable
2. Anota la firma exacta (method, path, query params, request body, response schemas)
3. Compara campo a campo con lo que el frontend necesita

No hagas grep superficial: algunas operaciones tienen nombres no obvios.
Fíjate también en los schemas de componentes (`#/components/schemas/`) porque los
gaps suelen estar en campos ausentes dentro de schemas que sí existen.

### Paso 2.5 — Contrastar contra decisiones arquitectónicas confirmadas

Antes de clasificar nada como GAP o de escribir una pregunta para el arquitecto, comprueba si lo
que has encontrado en el spec **contradice** algo ya resuelto en el bloque "Decisiones
arquitectónicas confirmadas" del `CLAUDE.md` raíz o en `.claude/rules/architecture.md`
(ej. un header de auth ya retirado, un servicio ya descartado como Business Central, un rol ya
eliminado como `cae-proveedor`). Si contradice una decisión confirmada:

- **No es un GAP.** No es una pregunta abierta. Es un spec desactualizado.
- Documéntalo como nota/observación (footnote o bloque `>`), afirmando cuál es la decisión vigente
  y citando su fuente, y como mucho recomienda que el equipo backend regenere ese YAML.
- Nunca lo incluyas en "SECCIÓN 5 — Preguntas pendientes para el arquitecto": esa sección es solo
  para decisiones de modelo de datos o negocio genuinamente sin resolver, no para re-litigar algo
  ya decidido.
- El mock del frontend **nunca** debe modelarse contra el patrón obsoleto, aunque aparezca en un
  spec "canónico".

### Paso 3 — Clasificar cada operación

Para cada operación que la vista requiere, clasifica como:

- ✅ **Existe y es usable tal cual** — documenta su firma real con ejemplo
- ⚠️ **Existe pero incompleto** — documenta qué falta (campos, params, semántica)
- ❌ **No existe** — propón el contrato completo

### Paso 4 — Generar el documento

Sigue el template de `references/template.md`. Reglas de calidad:

- **Granularidad de componente**: cada fila de la tabla §2 es un elemento visual
  distinto o una acción. No agrupar "toda la tabla" como una línea.
- **Mensajes de ejemplo realistas**: usa datos del dominio CAE (empresas como
  "Sacyr Chile", documentos como "Evaluación de Riesgos", códigos como "SC-P01").
  No uses `"string"` o `"example"` como valores.
- **GAPs con contrato propuesto en YAML**: cada GAP bloqueante o de prioridad alta
  debe incluir el schema YAML propuesto + al menos un ejemplo request + un ejemplo
  response 200 + el response de error más probable.
- **Preguntas abiertas para el arquitecto**: solo las que requieren decisión de
  modelo de datos o negocio, no preguntas técnicas de implementación obvias.
- **Prioridad**:
  - 🔴 Bloqueante — la vista no puede funcionar sin este endpoint/campo
  - 🟡 Alta — funcionalidad core degradada sin él
  - 🟢 Media — mejora o previsión para escalar

### Paso 5 — Escribir el archivo y confirmar

Escribe el documento en:
```
/Users/john-thinkia/Developer/projects/thinkia-2026/ontime/portal-cae/paquete/assets/api-pablo/api-spec/{vista-kebab}-view-spec.md
```

Termina con un resumen de:
- Nº de operaciones ✅ / ⚠️ / ❌
- Los 3 GAPs más bloqueantes
- Siguiente paso recomendado (p.ej. "presentar GAP-1 y GAP-3 al arquitecto antes de conectar el BFF")

## Referencia del template

Lee `references/template.md` para la estructura exacta del documento.
Los documentos existentes (`matriz-normativa-view-spec.md`, `tipos-documento-view-spec.md`)
son la referencia canónica de calidad — el output debe estar a ese nivel.
