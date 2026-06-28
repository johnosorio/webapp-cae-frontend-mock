# V-SUJ-D06-select · Selector de centro de trabajo en formulario de carga

| Campo             | Valor                                                                                     |
|-------------------|-------------------------------------------------------------------------------------------|
| ID Vista          | V-SUJ-D06-select                                                                          |
| Proceso origen    | P-12 · Sujetos v3.1                                                                       |
| Nodo              | SUJ-D06                                                                                   |
| Flujo             | :select                                                                                   |
| Actor             | ACT-A01 · Técnico PRL                                                                     |
| Pantalla anterior | V-FIL-P01-ok (cuando el sujeto documental "centroTrabajo" es seleccionado en el formulario) |
| Pantalla siguiente| V-FIL-P01-ok (al seleccionar un centro de trabajo; el campo `centroTrabajoId` queda relleno en el formulario) |

---

## Qué muestra

- Subcomponente selector superpuesto o integrado en el formulario FIL-P01
- Campo de búsqueda con etiqueta "Centro de trabajo" y placeholder "Buscar por nombre o código"
- Lista desplegable de centros de trabajo asociados al proveedor actualmente seleccionado en el formulario, con las siguientes columnas:
  - Nombre del centro de trabajo
  - Dirección
  - Código de centro
- Indicador de campo obligatorio: "Requerido para sujeto CENTRO_DE_TRABAJO"
- Mensaje de ayuda bajo el campo: "Seleccione el centro de trabajo al que pertenece este documento."
- Aviso de lista vacía (cuando aplica): "No hay centros de trabajo registrados para este proveedor."

---

## Acciones disponibles

| Acción (CTA)                  | Destino                                                              | Condición                                                 |
|-------------------------------|----------------------------------------------------------------------|-----------------------------------------------------------|
| [Seleccionar]                 | → V-FIL-P01-ok con `centroTrabajoId` relleno                         | Solo activo cuando hay un elemento seleccionado en la lista |
| [Buscar por nombre o código]  | Filtra la lista desplegable en tiempo real                           | Siempre activo mientras el campo de búsqueda esté visible |
| [Cancelar] / [Cerrar selector]| → V-FIL-P01-ok sin cambios en `centroTrabajoId`                      | Siempre activo                                            |

---

## Reglas de comportamiento

- El campo `centroTrabajoId` es **obligatorio** cuando el sujeto documental seleccionado es `CENTRO_DE_TRABAJO` (SUJ-D06). El formulario FIL-P01 no puede enviarse sin este valor relleno.
- La lista de centros de trabajo se filtra por el proveedor seleccionado en el formulario en el momento de abrir el selector. Si el proveedor cambia después de seleccionar un centro, el valor de `centroTrabajoId` se limpia automáticamente.
- Si no hay centros de trabajo registrados para el proveedor seleccionado, se muestra únicamente el aviso "No hay centros de trabajo registrados para este proveedor." y el botón [Seleccionar] permanece deshabilitado.
- El valor seleccionado persiste en el formulario FIL-P01 al navegar entre campos o al cambiar otros parámetros del formulario que no sean el proveedor.
- La búsqueda filtra por nombre del centro (contiene, sin distinguir mayúsculas/minúsculas) y por código de centro (coincidencia exacta o parcial desde el inicio).
- Este selector es un **nuevo sujeto introducido en v3.1**; no existía en versiones anteriores del formulario de carga.
- Este selector es un subcomponente del formulario FIL-P01; no es una pantalla independiente sino un panel modal o sección expandida dentro del mismo formulario.

---

## Navegación

```
V-FIL-P01-ok → [sujeto=centroTrabajo] → V-SUJ-D06-select → [Seleccionar centro] → V-FIL-P01-ok (con centroTrabajoId)
                                                           → [Cancelar] → V-FIL-P01-ok (sin cambios)
```
