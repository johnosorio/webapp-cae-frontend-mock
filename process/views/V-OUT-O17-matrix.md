# V-OUT-O17-matrix · Matriz normativa completa — 48 tipos × 7 sujetos × escenario (CAT-D04)

| Campo             | Valor                                                                 |
|-------------------|-----------------------------------------------------------------------|
| ID Vista          | V-OUT-O17-matrix                                                     |
| Proceso origen    | P-14 · Matriz normativa                                              |
| Nodo              | OUT-O17                                                              |
| Flujo             | :matrix                                                               |
| Actor             | ACT-A01 · Técnico PRL / ACT-A02 · Admin CAE                         |
| Pantalla anterior | Menú de administración → "Matriz normativa" · V-CAT-D04-update (tras actualización del catálogo) |
| Pantalla siguiente| V-OUT-O17-filter-scenario · V-OUT-O17-filter-subject                |

---

## Qué muestra

- Encabezado: **"Matriz normativa CAT-D04"** con subtítulo indicando escenario activo (p.ej. "Escenario activo: SC-P01 — obra con coordinación de actividades")
- Selector de escenario activo: desplegable SC-P01 · SC-P02 · SC-P03 · SC-P04 · SC-P05 · SC-P06 · SC-P07
- Tabla matricial scrollable horizontalmente:
  - **Filas**: 48 tipos de documento (identificados por código y nombre)
  - **Columnas**: 7 sujetos documentales — empresa, trabajador, trabajadorAutonomo, centroTrabajo, eventoCoordinacion, maquinaria, subcontrata
  - **Celdas**: flag OB / OP / NA con codificación de color:
    - OB = verde (obligatorio)
    - OP = amarillo (opcional)
    - NA = gris (no aplica)
- Metadatos expandibles por tipo de documento (fila), accesibles con [▶ Ver detalle]:
  - `plazoInicio` — días desde inicio de contrato
  - `plazoPresentacion` — días para presentar desde emisión
  - `quienAprueba` — actor que aprueba (Técnico PRL / Admin CAE / Sistema)
  - `renovacionNormativaDias` — días de validez antes de renovación
  - `requiereOcr` — true/false (OCR desactivado en v1: `CAE_OCR_ENABLED=false`)
  - `bloqueanteAnteInicio` — true/false (bloquea el inicio si no está aprobado)
- Panel de filtros en cabecera:
  - Filtro por escenario CAE: botón [Filtrar por escenario] → V-OUT-O17-filter-scenario
  - Filtro por sujeto: botón [Filtrar por sujeto] → V-OUT-O17-filter-subject
- Botones de acción en cabecera:
  - [Exportar CSV] — descarga la matriz completa en formato CSV
  - [Actualizar catálogo] — solo visible para cae-admin; ejecuta ACT-05

---

## Acciones disponibles

| Acción (CTA)              | Destino                         | Condición                                              |
|---------------------------|---------------------------------|--------------------------------------------------------|
| [Filtrar por escenario]   | → V-OUT-O17-filter-scenario     | Siempre visible                                        |
| [Filtrar por sujeto]      | → V-OUT-O17-filter-subject      | Siempre visible                                        |
| [Exportar CSV]            | → descarga directa del archivo  | Siempre visible                                        |
| [Actualizar catálogo]     | → ejecuta ACT-05 → V-CAT-D04-update | Solo visible y activo para cae-admin              |
| [▶ Ver detalle] por fila  | → expande metadatos del tipo    | Siempre visible por fila                               |

---

## Reglas de comportamiento

- Endpoint: `GET /tipos-documento/matriz` sin filtros → devuelve todos los 48 tipos × 7 sujetos × escenario.
- Acceso restringido: solo roles `cae-admin` y `cae-equipo-prl`; cualquier otro rol recibe HTTP 403.
- Si no hay tipos definidos para una combinación tipo-sujeto: celda NA gris (no se omite la celda).
- La tabla es scrollable horizontalmente dentro de su contenedor; el body de la página no hace scroll horizontal.
- El selector de escenario activo filtra la visualización de flags OB/OP/NA en la tabla sin navegar a otra vista; un cambio de escenario actualiza los valores sin recargar la página.
- La caché de CAT-D04 se invalida tras la ejecución de ACT-05 (acción [Actualizar catálogo]); la siguiente consulta OUT-O17 retorna datos frescos.
- [Actualizar catálogo] está **deshabilitado** para el rol `cae-equipo-prl`; se muestra en gris con tooltip "Solo Admin CAE puede actualizar el catálogo".
- Al hacer clic en una celda OB o OP se muestra un panel flotante con el detalle del tipo documental para ese sujeto en el escenario activo.
- `requiereOcr=true` se muestra como dato informativo pero el campo no tiene efecto operativo mientras `CAE_OCR_ENABLED=false`.

---

## Navegación

```
menu-administracion → [Matriz normativa] → V-OUT-O17-matrix
V-CAT-D04-update → [Ver matriz actualizada] → V-OUT-O17-matrix
V-OUT-O17-matrix → [Filtrar por escenario] → V-OUT-O17-filter-scenario
V-OUT-O17-matrix → [Filtrar por sujeto] → V-OUT-O17-filter-subject
V-OUT-O17-matrix → [Actualizar catálogo] → V-CAT-D04-update
```
