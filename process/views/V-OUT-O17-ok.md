# V-OUT-O17-ok · Matriz normativa de documentos requeridos

| Campo             | Valor                                                                  |
|-------------------|------------------------------------------------------------------------|
| ID Vista          | V-OUT-O17-ok                                                           |
| Proceso origen    | P-14 · Consulta de matriz normativa de documentos por escenario        |
| Nodo              | OUT-O17                                                                |
| Flujo             | :ok (happy path)                                                       |
| Actor             | ACT-A01 (Técnico PRL) · ACT-A02 (Admin CAE)                           |
| API               | GET /tipos-documento/matriz                                            |
| Pantalla anterior | Menú principal · Configuración normativa · Detalle de contrato         |
| Pantalla siguiente| → selección de escenario CAE (P-11) · → detalle de tipo de documento   |

---

## Qué muestra

- **Cabecera "Matriz normativa"**: título con descripción: "Documentos requeridos por tipo de sujeto y escenario CAE".
- **Filtros activos**: selector de escenario (SC-P01..SC-P07 + todos), selector de sujeto (7 tipos), selector de catálogo (CAT-D02, CAT-D03, CAT-D04, CAT-D05), y toggle "Solo obligatorios".
- **Tabla matriz** con columnas: Tipo documento · Código · Sujeto aplicable · Flag (OB / OP / NA) · Escenario(s) · Catálogo origen · Descripción normativa.
- **Leyenda de flags**: OB = Obligatorio · OP = Opcional · NA = No aplica según este escenario/sujeto.
- **Panel de catálogos referenciados**: CAT-D02 (catálogo general), CAT-D03 (catálogo sectorial), CAT-D04 (paquete normativo RD 1627/1997 construcción), CAT-D05 (paquete normativo específico nuevo v3.1).
- **Indicador de sujetos activos**: los 7 sujetos del v3.1 (EMPRESA_CONTRATISTA, TRABAJADOR_AUTÓNOMO, CENTRO_DE_TRABAJO, EVENTO_COORDINACIÓN, RECURSO_PREVENTIVO, PROVEEDOR_SERVICIOS, MAQUINARIA_EXTERNA) con sus iconos y disponibilidad.
- **Contador de resultados**: "N tipos de documento · M filas en matriz".
- **Botón exportar**: "[Exportar a CSV]" — descarga la matriz filtrada.

---

## Acciones disponibles

| Acción (CTA)                  | Destino                         | Condición               |
|-------------------------------|---------------------------------|-------------------------|
| [Seleccionar escenario ...]   | dropdown → filtra la tabla      | Siempre                 |
| [Seleccionar sujeto ...]      | dropdown → filtra la tabla      | Siempre                 |
| [Seleccionar catálogo ...]    | dropdown → filtra por CAT-Dxx   | Siempre                 |
| [Solo obligatorios] toggle    | filtra filas con flag OB        | Siempre                 |
| [Ver detalle tipo documento]  | → ficha tipo de documento       | Al hacer click en fila  |
| [Exportar a CSV]              | descarga CSV de la vista filtrada | Siempre               |
| [Cerrar / Volver]             | → pantalla anterior             | Siempre                 |

---

## Reglas de comportamiento

- La API `GET /tipos-documento/matriz` devuelve la matriz completa desde CAT-D02/D03/D04/D05 cruzada con los 7 sujetos v3.1.
- Los flags OB/OP/NA por sujeto provienen de CAT-D04 para escenarios SC-P01/SC-P02 (RD 1627/1997) y de CAT-D02/D03 para el resto.
- El filtro de escenario afecta a los flags mostrados: un mismo tipo de documento puede ser OB para SC-P01 y OP para SC-P04.
- Por defecto la tabla muestra todos los escenarios y todos los sujetos sin filtro previo.
- La exportación CSV incluye exactamente las filas visibles con los filtros activos en el momento del click.
- Los sujetos nuevos de v3.1 (TRABAJADOR_AUTÓNOMO, CENTRO_DE_TRABAJO, EVENTO_COORDINACIÓN) pueden tener NA para muchos tipos de documento en escenarios de la normativa general.

---

## Navegación

```
Menú principal → [Matriz normativa] → GET /tipos-documento/matriz → V-OUT-O17-ok
V-OUT-O17-ok → [filtros] → tabla actualizada (sin cambio de ruta)
V-OUT-O17-ok → [fila] → detalle tipo de documento
V-OUT-O17-ok → [error API] → V-OUT-O17-error
```
