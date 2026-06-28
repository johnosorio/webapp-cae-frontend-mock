# V-SUJ-D04-select · Selector de trabajador autónomo en formulario de carga

| Campo             | Valor                                                                                    |
|-------------------|------------------------------------------------------------------------------------------|
| ID Vista          | V-SUJ-D04-select                                                                         |
| Proceso origen    | P-12 · Sujetos v3.1                                                                      |
| Nodo              | SUJ-D04                                                                                  |
| Flujo             | :select                                                                                  |
| Actor             | ACT-A01 · Técnico PRL                                                                    |
| Pantalla anterior | V-FIL-P01-ok (cuando el sujeto documental "trabajadorAutónomo" es seleccionado en el formulario) |
| Pantalla siguiente| V-FIL-P01-ok (al seleccionar un trabajador autónomo; el campo `trabajadorAutonomoId` queda relleno en el formulario) |

---

## Qué muestra

- Subcomponente selector superpuesto o integrado en el formulario FIL-P01
- Campo de búsqueda con etiqueta "Trabajador autónomo" y placeholder "Buscar por nombre o NIF"
- Lista desplegable de trabajadores autónomos registrados para el proveedor actualmente seleccionado en el formulario, con las siguientes columnas:
  - Nombre completo del trabajador autónomo
  - NIF
  - Estado (activo / inactivo)
- Indicador de campo obligatorio: "Requerido para sujeto TRABAJADOR_AUTÓNOMO"
- Mensaje de ayuda bajo el campo: "Seleccione el trabajador autónomo al que pertenece este documento."
- Aviso de lista vacía (cuando aplica): "No hay trabajadores autónomos registrados para este proveedor."

---

## Acciones disponibles

| Acción (CTA)                  | Destino                                                               | Condición                                              |
|-------------------------------|-----------------------------------------------------------------------|--------------------------------------------------------|
| [Seleccionar]                 | → V-FIL-P01-ok con `trabajadorAutonomoId` relleno                    | Solo activo cuando hay un elemento seleccionado en la lista |
| [Buscar por nombre o NIF]     | Filtra la lista desplegable en tiempo real                            | Siempre activo mientras el campo de búsqueda esté visible |
| [Cancelar] / [Cerrar selector]| → V-FIL-P01-ok sin cambios en `trabajadorAutonomoId`                 | Siempre activo                                         |

---

## Reglas de comportamiento

- El campo `trabajadorAutonomoId` es **obligatorio** cuando el sujeto documental seleccionado es `TRABAJADOR_AUTÓNOMO` (SUJ-D04). El formulario FIL-P01 no puede enviarse sin este valor relleno.
- La lista de trabajadores autónomos se filtra por el proveedor seleccionado en el formulario en el momento de abrir el selector. Si el proveedor cambia después de seleccionar un trabajador autónomo, el valor de `trabajadorAutonomoId` se limpia automáticamente.
- Si no hay trabajadores autónomos registrados para el proveedor seleccionado, se muestra únicamente el aviso "No hay trabajadores autónomos registrados para este proveedor." y el botón [Seleccionar] permanece deshabilitado.
- El valor seleccionado persiste en el formulario FIL-P01 al navegar entre campos o al cambiar otros parámetros del formulario que no sean el proveedor.
- Solo se muestran trabajadores autónomos en estado **activo** por defecto. Los trabajadores en estado inactivo se muestran con indicador visual diferenciado y no pueden seleccionarse.
- La búsqueda filtra por nombre completo (contiene, sin distinguir mayúsculas/minúsculas) y por NIF (coincidencia exacta o parcial desde el inicio).
- Este selector es un subcomponente del formulario FIL-P01; no es una pantalla independiente sino un panel modal o sección expandida dentro del mismo formulario.

---

## Navegación

```
V-FIL-P01-ok → [sujeto=trabajadorAutónomo] → V-SUJ-D04-select → [Seleccionar trabajador] → V-FIL-P01-ok (con trabajadorAutonomoId)
                                                                → [Cancelar] → V-FIL-P01-ok (sin cambios)
```
